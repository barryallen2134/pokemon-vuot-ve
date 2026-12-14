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
  /** Tỉ lệ bắt (docs/TI-LE-BAT.md). Công thức trong src/logic/catch.ts. */
  catch: {
    /** Cơ hội khi tin tưởng vừa đủ mốc lấy bóng. */
    atThreshold: { easy: 0.65, medium: 0.5, hard: 0.3 } as Record<Difficulty, number>,
    /** Cơ hội khi tin tưởng 100. */
    atMax: { easy: 1.0, medium: 0.95, hard: 0.85 } as Record<Difficulty, number>,
    /** Mỗi lần trượt trong cùng lần gặp, lần ném sau dễ hơn thêm. */
    bonusPerMiss: 0.15,
    /** Ném trượt trừ tin tưởng. */
    missPenalty: -5,
    /** Con huyền thoại: ghi đè cơ hội, không cộng thêm khi trượt, và không bao giờ vượt maxChance. */
    override: {
      mew: { atThreshold: 0.03, atMax: 0.09, bonusPerMiss: 0, maxChance: 0.09 },
    } as Partial<Record<PokemonId, { atThreshold: number; atMax: number; bonusPerMiss: number; maxChance: number }>>,
  },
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

  /** Phòng ở nhà. */
  home: {
    /** Số con tối đa trong phòng; các con khác ở trong Album. */
    roomMax: 6,
    walkSpeed: 36,
    /** Tốc độ con được chọn đi ra giữa thảm. */
    toRugSpeed: 100,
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

    // 7 con mới (docs/UPGRADE.md mục 2 và Bước 4)
    bulbasaurSitMs: [4000, 7000] as const,
    bulbasaurSpeed: 26,
    squirtleSpeed: 52,
    togepiSpeed: 40,
    togepiStopPx: 70,
    piplupSpeed: 46,
    piplupPoseEveryMs: 5000,
    meowthSpeed: 120,
    meowthRestMs: 1000,
    mimikyuNoticePx: 100,
    mimikyuRetreatPx: 60,
    mimikyuRetreatMs: 1000,
    mimikyuSpeed: 90,
    mewLift: [30, 60] as const,
    mewLoopMs: 9000,

    /** Cuộn camera bằng phím mũi tên (px/giây) và bằng nút ở mép màn hình (px mỗi lần bấm). */
    scrollKeySpeed: 700,
    scrollButtonStep: 480,
    /** Kéo quá số px này là cuộn, dưới là bấm chọn. */
    dragThresholdPx: 8,
  },
};
