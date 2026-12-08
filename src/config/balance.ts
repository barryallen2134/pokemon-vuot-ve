// Mọi con số cân bằng, lấy từ bảng "Con số cân bằng" trong docs/SPEC.md.
// Riêng thời gian nghỉ 1,5 giây giữa hai lần tính điểm nằm trong TUNING của src/gesture/engine.ts.
import type { Difficulty, PokemonId } from './pokemon';

export const BALANCE = {
  /** Tin tưởng lúc gặp (trên 100). */
  trustStart: 30,
  trustMax: 100,

  /** Động tác thích. */
  likeGain: 20,
  /** Ngoại lệ cho động tác thích (Snorlax tăng chậm). */
  likeGainOverride: { snorlax: 12 } as Partial<Record<PokemonId, number>>,
  /** Động tác bình thường. */
  neutralGain: 5,
  /** Động tác ghét. */
  hatePenalty: -20,

  /** Mức được lấy bóng. */
  ballThreshold: 60,
  /** Tỉ lệ bắt = tin tưởng / 100 × hệ số. */
  catchFactor: { easy: 1.0, medium: 0.85, hard: 0.7 } as Record<Difficulty, number>,
  /** Ném trượt. */
  missPenalty: -10,
  /** Số bóng mỗi lần gặp. */
  ballsPerEncounter: 3,
  /** Con bỏ chạy quay lại đồng cỏ sau (ms). */
  fleeReturnMs: 20_000,

  /** Thân thiết ở nhà. */
  friendship: {
    max: 100,
    like: 5,
    neutral: 2,
    hate: -3,
    perHeart: 20,
  },

  /** Thời gian giữ biểu cảm sau một lần vuốt (ms). */
  expressionMs: 2000,

  /** Hành vi ngoài đồng cỏ. */
  meadow: {
    psyduckDelayMs: 1000,
    gengarVisibleMs: 4000,
    gengarHiddenMs: 2000,
    walkSpeed: 44,      // px/giây (canvas 960×540)
    dashSpeed: 140,     // Pikachu
    patrolSpeed: 56,    // Charmander
  },
};
