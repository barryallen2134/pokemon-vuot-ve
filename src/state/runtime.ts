// Trạng thái chỉ sống trong phiên chơi (không lưu): con nào đang bỏ chạy.
import { BALANCE } from '../config/balance';
import type { PokemonId } from '../config/pokemon';

const fledUntil = new Map<PokemonId, number>();

/** Vị trí camera đồng cỏ, để quay lại từ màn Làm quen vẫn thấy đúng chỗ cũ. */
export const meadowView: { scrollX: number | null } = { scrollX: null };

/** Con bỏ chạy quay lại đồng cỏ sau BALANCE.fleeReturnMs. */
export function markFled(id: PokemonId) {
  fledUntil.set(id, Date.now() + BALANCE.fleeReturnMs);
}

export function isAway(id: PokemonId): boolean {
  const t = fledUntil.get(id);
  if (t === undefined) return false;
  if (Date.now() >= t) {
    fledUntil.delete(id);
    return false;
  }
  return true;
}

/** Số giây còn lại trước khi con bỏ chạy quay lại (0 nếu đã về). */
export function secondsUntilBack(id: PokemonId): number {
  const t = fledUntil.get(id);
  return t === undefined ? 0 : Math.max(0, Math.ceil((t - Date.now()) / 1000));
}
