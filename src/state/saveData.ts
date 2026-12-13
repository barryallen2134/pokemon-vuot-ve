// Phần thuần của bản lưu (không đụng localStorage) để test được: mặc định, làm sạch, chuyển từ bản cũ.
import { BALANCE } from '../config/balance';
import { POKEMON_IDS, isPokemonId, type PokemonId } from '../config/pokemon';
import { DECOR_SLOTS, getDecor } from '../config/decor';
import { earnedItems, place } from '../logic/decor';

export const SAVE_VERSION = 3;

export interface SaveData {
  version: typeof SAVE_VERSION;
  caught: PokemonId[];
  friendship: Partial<Record<PokemonId, number>>;
  /** Các con đang ở trong phòng (tối đa BALANCE.home.roomMax), đều là con đã bắt. */
  room: PokemonId[];
  muted: boolean;
  congratsShown: boolean;
  /** Quà trang trí: món đã mở, và món đang đặt ở từng ô (id ô -> id món). */
  decor: { unlocked: string[]; placed: Record<string, string> };
}

export function defaultSave(): SaveData {
  return {
    version: SAVE_VERSION, caught: [], friendship: {}, room: [], muted: false, congratsShown: false,
    decor: { unlocked: [], placed: {} },
  };
}

/** Phòng mặc định: những con đã bắt đầu tiên theo thứ tự trong SPEC. */
export function defaultRoom(caught: readonly PokemonId[]): PokemonId[] {
  return POKEMON_IDS.filter((id) => caught.includes(id)).slice(0, BALANCE.home.roomMax);
}

/**
 * Đọc và làm sạch dữ liệu. Bản v1 (7 con, chưa có phòng) được giữ nguyên con đã bắt và
 * điểm thân thiết, thêm danh sách phòng. Màn chúc mừng của v1 là cho 7 con nên được đặt lại.
 * Hỏng hoặc phiên bản lạ thì bắt đầu mới.
 */
export function sanitizeSave(raw: unknown): SaveData {
  const d = defaultSave();
  if (!raw || typeof raw !== 'object') return d;
  const r = raw as Record<string, unknown>;
  if (r.version !== 1 && r.version !== 2 && r.version !== SAVE_VERSION) return d;
  if (Array.isArray(r.caught)) d.caught = [...new Set(r.caught.filter(isPokemonId))];
  if (r.friendship && typeof r.friendship === 'object') {
    for (const [id, v] of Object.entries(r.friendship as Record<string, unknown>)) {
      if (isPokemonId(id) && typeof v === 'number' && Number.isFinite(v)) {
        d.friendship[id] = Math.min(BALANCE.friendship.max, Math.max(0, Math.round(v)));
      }
    }
  }
  d.muted = r.muted === true;
  d.decor = sanitizeDecor(r.decor, d);
  if (r.version === 1) {
    d.room = defaultRoom(d.caught);
    d.congratsShown = false;
    return d;
  }
  if (Array.isArray(r.room)) {
    d.room = [...new Set(r.room.filter(isPokemonId))].filter((id) => d.caught.includes(id)).slice(0, BALANCE.home.roomMax);
  } else {
    d.room = defaultRoom(d.caught);
  }
  d.congratsShown = r.congratsShown === true;
  return d;
}

/**
 * Quà trang trí. Bản cũ chưa có (v1, v2): mở luôn các món đã đủ tim.
 * Món lạ, ô lạ, món chưa mở hoặc sai loại ô thì bỏ.
 */
function sanitizeDecor(raw: unknown, d: SaveData): SaveData['decor'] {
  const earned = earnedItems(d.friendship);
  const r = (raw && typeof raw === 'object' ? raw : {}) as { unlocked?: unknown; placed?: unknown };
  const saved = Array.isArray(r.unlocked) ? r.unlocked.filter((id): id is string => typeof id === 'string' && Boolean(getDecor(id))) : [];
  const unlocked = [...new Set([...saved, ...earned])];
  let placed: Record<string, string> = {};
  if (r.placed && typeof r.placed === 'object') {
    for (const [slot, item] of Object.entries(r.placed as Record<string, unknown>)) {
      if (typeof item === 'string' && DECOR_SLOTS.some((s) => s.id === slot)) placed = place(placed, unlocked, slot, item);
    }
  }
  return { unlocked, placed };
}
