// Lưu tiến trình vào localStorage: bộ sưu tập, thân thiết, phòng, tắt tiếng, nhạc nền. Có số phiên bản.
// Phần làm sạch và chuyển bản cũ nằm trong saveData.ts.
import { BALANCE } from '../config/balance';
import { POKEMON_IDS, type PokemonId } from '../config/pokemon';
import type { SpriteId } from '../config/evolution';
import { evolve, type EvolveResult } from '../logic/evolution';
import { heartCount } from '../logic/rules';
import { params } from './params';
import { defaultSave, sanitizeSave, type SaveData } from './saveData';

/**
 * ?debug=1 dùng bản lưu riêng, để thử (kể cả nút DEMO +1 TIM ở nhà) không làm bẩn bản lưu thật.
 * Khóa thật giữ nguyên tên cũ, đổi là người chơi mất hết Pokémon đã bắt.
 */
const KEY = params.debug ? 'pokemon-vuot-ve:save:debug' : 'pokemon-vuot-ve:save';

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
  /** Có phát nhạc nền không (khi không tắt tiếng hẳn). */
  get music(): boolean {
    return data.music;
  },
  setMusic(v: boolean) {
    data.music = v;
    persist();
  },
  /** Dạng hiện tại (chưa tiến hóa thì là chính loài gốc). */
  formOf(id: PokemonId): SpriteId {
    return data.forms[id] ?? id;
  },
  /**
   * Tiến hóa con `id` thành `target`. Đọc dữ liệu mới nhất, kiểm tra lại mọi điều kiện (tim, cấp tối đa,
   * dạng hợp lệ, `expectedForm` khớp dạng hiện tại để chặn bấm hai lần), rồi mới ghi và lưu một lần.
   */
  evolve(id: PokemonId, expectedForm: SpriteId, target: unknown): EvolveResult {
    const res = evolve(
      { species: id, form: data.forms[id] ?? id, hearts: heartCount(data.friendship[id] ?? 0) },
      expectedForm,
      target,
    );
    if (res.ok && res.form !== id) {
      data.forms = { ...data.forms, [id]: res.form };
      persist();
    }
    return res;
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
  /** Chơi lại từ đầu: xóa bộ sưu tập, thân thiết và phòng, giữ cài đặt âm thanh và nhạc. */
  reset() {
    const { muted, music } = data;
    data = { ...defaultSave(), muted, music };
    persist();
  },
};
