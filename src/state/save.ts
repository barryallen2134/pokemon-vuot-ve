// Lưu tiến trình vào localStorage: bộ sưu tập, thân thiết, phòng, tắt tiếng. Có số phiên bản.
// Phần làm sạch và chuyển bản cũ nằm trong saveData.ts.
import { BALANCE } from '../config/balance';
import { POKEMON_IDS, type PokemonId } from '../config/pokemon';
import { defaultSave, sanitizeSave, type SaveData } from './saveData';

const KEY = 'pokemon-vuot-ve:save';

function load(): SaveData {
  try {
    const text = window.localStorage.getItem(KEY);
    return text ? sanitizeSave(JSON.parse(text)) : defaultSave();
  } catch (err) {
    console.warn('Không đọc được bản lưu, bắt đầu mới', err);
    return defaultSave();
  }
}

let data: SaveData = load();
// Ghi lại ngay để bản cũ được nâng lên phiên bản mới
if (typeof window !== 'undefined') persist();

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
  /** Bắt được con mới: phòng còn chỗ thì vào phòng luôn. */
  addCaught(id: PokemonId) {
    if (data.caught.includes(id)) return;
    data.caught.push(id);
    data.friendship[id] ??= 0;
    if (data.room.length < BALANCE.home.roomMax) data.room.push(id);
    persist();
  },
  friendship(id: PokemonId): number {
    return data.friendship[id] ?? 0;
  },
  setFriendship(id: PokemonId, value: number) {
    data.friendship[id] = value;
    persist();
  },
  /** Các con đang ở trong phòng. */
  roomList(): PokemonId[] {
    return [...data.room];
  },
  /** Ghi lại danh sách phòng (chỉ nhận con đã bắt, tối đa roomMax). */
  setRoom(ids: readonly PokemonId[]) {
    data.room = [...new Set(ids)].filter((id) => data.caught.includes(id)).slice(0, BALANCE.home.roomMax);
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
  /** Chơi lại từ đầu: xóa bộ sưu tập, thân thiết và phòng, giữ cài đặt âm thanh. */
  reset() {
    const muted = data.muted;
    data = { ...defaultSave(), muted };
    persist();
  },
};
