// Công thức tin tưởng, tỉ lệ bắt và thân thiết. Hàm thuần, không đụng tới Phaser hay DOM.
import { BALANCE } from '../config/balance';
import type { Difficulty, PokemonDef } from '../config/pokemon';
import type { GestureLabel } from '../gesture/types';

export type Reaction = 'like' | 'hate' | 'neutral';

export function reactionTo(p: PokemonDef, label: GestureLabel): Reaction {
  if (label === p.likes) return 'like';
  if (label === p.hates) return 'hate';
  return 'neutral';
}

export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

// ---------------------------------------------------------------------------
// Tin tưởng (màn làm quen)
// ---------------------------------------------------------------------------

export function trustDelta(p: PokemonDef, label: GestureLabel): number {
  switch (reactionTo(p, label)) {
    case 'like':
      return BALANCE.likeGainOverride[p.id] ?? BALANCE.likeGain;
    case 'hate':
      return BALANCE.hatePenalty;
    default:
      return BALANCE.neutralGain;
  }
}

export function applyTrust(trust: number, delta: number): number {
  return clamp(trust + delta, 0, BALANCE.trustMax);
}

export function canTakeBall(trust: number): boolean {
  return trust >= BALANCE.ballThreshold;
}

/** Tỉ lệ bắt = tin tưởng ÷ 100 × hệ số độ khó. */
export function catchChance(trust: number, difficulty: Difficulty): number {
  return clamp(trust / 100, 0, 1) * BALANCE.catchFactor[difficulty];
}

/** `rand` trả về số trong [0, 1), truyền vào để test được. */
export function rollCatch(trust: number, difficulty: Difficulty, rand: () => number = Math.random): boolean {
  return rand() < catchChance(trust, difficulty);
}

export type AfterMiss = { trust: number; next: 'petting' | 'aiming' | 'escaped' };

/**
 * Ném trượt: trừ 10 tin tưởng. `ballsLeft` là số bóng còn lại sau cú ném vừa rồi.
 * Hết bóng hoặc tin tưởng về 0 thì bỏ chạy; dưới mức lấy bóng thì phải làm quen lại.
 */
export function afterMiss(trust: number, ballsLeft: number): AfterMiss {
  const t = applyTrust(trust, BALANCE.missPenalty);
  if (ballsLeft <= 0 || t <= 0) return { trust: t, next: 'escaped' };
  return { trust: t, next: canTakeBall(t) ? 'aiming' : 'petting' };
}

// ---------------------------------------------------------------------------
// Thân thiết (ở nhà)
// ---------------------------------------------------------------------------

export function friendshipDelta(reaction: Reaction): number {
  return BALANCE.friendship[reaction];
}

export function applyFriendship(value: number, delta: number): number {
  return clamp(value + delta, 0, BALANCE.friendship.max);
}

/** Mỗi 20 điểm là một tim. */
export function heartCount(value: number): number {
  return Math.floor(clamp(value, 0, BALANCE.friendship.max) / BALANCE.friendship.perHeart);
}

export const MAX_HEARTS = Math.floor(BALANCE.friendship.max / BALANCE.friendship.perHeart);
