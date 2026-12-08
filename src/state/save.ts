// Lưu tiến trình vào localStorage: bộ sưu tập, thân thiết, tắt tiếng. Có số phiên bản.
import { POKEMON_IDS, isPokemonId, type PokemonId } from '../config/pokemon';
import { BALANCE } from '../config/balance';

const KEY = 'pokemon-vuot-ve:save';
const VERSION = 1;

export interface SaveData {
  version: typeof VERSION;
  caught: PokemonId[];
  friendship: Partial<Record<PokemonId, number>>;
  muted: boolean;
  congratsShown: boolean;
}

function defaults(): SaveData {
  return { version: VERSION, caught: [], friendship: {}, muted: false, congratsShown: false };
}

/** Đọc và làm sạch dữ liệu; hỏng hoặc khác phiên bản thì bắt đầu mới. */
function sanitize(raw: unknown): SaveData {
  const d = defaults();
  if (!raw || typeof raw !== 'object') return d;
  const r = raw as Record<string, unknown>;
  if (r.version !== VERSION) return d;
  if (Array.isArray(r.caught)) d.caught = [...new Set(r.caught.filter(isPokemonId))];
  if (r.friendship && typeof r.friendship === 'object') {
    for (const [id, v] of Object.entries(r.friendship as Record<string, unknown>)) {
      if (isPokemonId(id) && typeof v === 'number' && Number.isFinite(v)) {
        d.friendship[id] = Math.min(BALANCE.friendship.max, Math.max(0, Math.round(v)));
      }
    }
  }
  d.muted = r.muted === true;
  d.congratsShown = r.congratsShown === true;
  return d;
}

function load(): SaveData {
  try {
    const text = window.localStorage.getItem(KEY);
    return text ? sanitize(JSON.parse(text)) : defaults();
  } catch (err) {
    console.warn('Không đọc được bản lưu, bắt đầu mới', err);
    return defaults();
  }
}

let data: SaveData = load();

function persist() {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(data));
  } catch (err) {
    console.warn('Không lưu được tiến trình', err);
  }
}

export const save = {
  isCaught(id: PokemonId): boolean {
    return data.caught.includes(id);
  },
  /** Danh sách đã bắt, theo thứ tự trong SPEC. */
  caughtList(): PokemonId[] {
    return POKEMON_IDS.filter((id) => data.caught.includes(id));
  },
  caughtCount(): number {
    return data.caught.length;
  },
  addCaught(id: PokemonId) {
    if (data.caught.includes(id)) return;
    data.caught.push(id);
    data.friendship[id] ??= 0;
    persist();
  },
  friendship(id: PokemonId): number {
    return data.friendship[id] ?? 0;
  },
  setFriendship(id: PokemonId, value: number) {
    data.friendship[id] = value;
    persist();
  },
  get muted(): boolean {
    return data.muted;
  },
  setMuted(v: boolean) {
    data.muted = v;
    persist();
  },
  get congratsShown(): boolean {
    return data.congratsShown;
  },
  markCongratsShown() {
    data.congratsShown = true;
    persist();
  },
  hasProgress(): boolean {
    return data.caught.length > 0 || Object.keys(data.friendship).length > 0;
  },
  /** Chơi lại từ đầu: xóa bộ sưu tập và thân thiết, giữ cài đặt âm thanh. */
  reset() {
    const muted = data.muted;
    data = { ...defaults(), muted };
    persist();
  },
};
