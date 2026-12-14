// Công thức tin tưởng và thân thiết. Hàm thuần, không đụng tới Phaser hay DOM.
import { BALANCE } from '../config/balance';
import type { PokemonDef } from '../config/pokemon';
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

// Tỉ lệ bắt và ném trượt: src/logic/catch.ts (docs/TI-LE-BAT.md).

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
