// Tỉ lệ bắt Pokémon. Hàm thuần, không đụng Phaser hay DOM. Con số nằm trong BALANCE.catch.
import { BALANCE } from '../config/balance';
import type { Difficulty, PokemonId } from '../config/pokemon';

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * Cơ hội bắt (0 đến 1).
 * - Ở mốc lấy bóng (60) là atThreshold, tin tưởng 100 là atMax, ở giữa tăng đều.
 * - Dưới mốc (sau khi ném trượt) giảm dần theo tin tưởng.
 * - Mỗi lần trượt trong lần gặp này cộng thêm bonusPerMiss: càng ném càng dễ trúng.
 */
export function catchChance(trust: number, difficulty: Difficulty, misses = 0, id?: PokemonId): number {
  const c = BALANCE.catch;
  const o = id ? c.override[id] : undefined;
  const th = BALANCE.ballThreshold;
  const lo = o?.atThreshold ?? c.atThreshold[difficulty];
  const hi = o?.atMax ?? c.atMax[difficulty];
  const bonus = o?.bonusPerMiss ?? c.bonusPerMiss;
  const base = trust >= th
    ? lo + ((clamp(trust, th, BALANCE.trustMax) - th) / (BALANCE.trustMax - th)) * (hi - lo)
    : lo * clamp(trust, 0, th) / th;
  return clamp(base + misses * bonus, 0, o?.maxChance ?? 1);
}

export interface CatchRoll {
  caught: boolean;
  /** Số lần bóng lắc trước khi có kết quả: bắt được luôn là 3; trượt là 1 đến 3, càng sát càng nhiều. */
  shakes: 1 | 2 | 3;
}

/** `rand` trả về số trong [0, 1), truyền vào để test được. */
export function rollCatch(
  trust: number, difficulty: Difficulty, misses = 0, rand: () => number = Math.random, id?: PokemonId,
): CatchRoll {
  const chance = catchChance(trust, difficulty, misses, id);
  const r = rand();
  if (r < chance) return { caught: true, shakes: 3 };
  // Trượt sát (r chỉ hơn chance một chút) thì bóng lắc nhiều lần hơn, cho cảm giác "suýt nữa"
  const closeness = chance >= 1 ? 1 : 1 - (r - chance) / (1 - chance);
  return { caught: false, shakes: closeness > 0.66 ? 3 : closeness > 0.33 ? 2 : 1 };
}

export type AfterMiss = { trust: number; next: 'aiming' | 'escaped' };

/**
 * Ném trượt: trừ missPenalty tin tưởng. Còn bóng thì ném tiếp được ngay, kể cả khi tin tưởng tụt dưới 60
 * (người chơi có thể bấm "Quay lại vuốt ve" để tăng cơ hội). Hết bóng hoặc tin tưởng về 0 thì bỏ chạy.
 */
export function afterMiss(trust: number, ballsLeft: number): AfterMiss {
  const t = clamp(trust + BALANCE.catch.missPenalty, 0, BALANCE.trustMax);
  if (ballsLeft <= 0 || t <= 0) return { trust: t, next: 'escaped' };
  return { trust: t, next: 'aiming' };
}

/** Chữ cho người chơi thay vì con số. */
export function chanceWord(chance: number): string {
  if (chance >= 0.9) return 'Gần như chắc';
  if (chance >= 0.7) return 'Cao';
  if (chance >= 0.45) return 'Vừa';
  if (chance > 0) return 'Thấp';
  return 'Chưa thể';
}

/** Xác suất bắt được trong cả lần gặp nếu ném liên tục từ mức tin tưởng `trust` (dùng để cân bằng và test). */
export function encounterOdds(trust: number, difficulty: Difficulty, balls = BALANCE.ballsPerEncounter, id?: PokemonId): number {
  let fail = 1;
  let t = trust;
  for (let i = 0; i < balls && t > 0; i++) {
    fail *= 1 - catchChance(t, difficulty, i, id);
    t = clamp(t + BALANCE.catch.missPenalty, 0, BALANCE.trustMax);
  }
  return 1 - fail;
}
