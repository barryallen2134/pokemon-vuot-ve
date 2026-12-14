// src/config/encounterLayout.ts
// Bố cục màn Làm quen, tọa độ logic 960x540. Sửa vị trí chỉ ở file này.
export interface Rect { x: number; y: number; w: number; h: number }

export const ENCOUNTER_UI = {
  status: { x: 12, y: 12, w: 312, h: 142 },    // tên, tin tưởng, cơ hội bắt, bóng
  menu: { x: 676, y: 12, w: 272, h: 48 },      // âm thanh (3 trạng thái), rời đi
  portrait: { x: 12, y: 358, w: 166, h: 166 }, // biểu cảm, phóng 4 lần
  message: { x: 190, y: 420, w: 514, h: 104 }, // lời dẫn và nút chính
  gesture: { x: 716, y: 306, w: 232, h: 218 }, // khung "Đang nhận" và 6 nút động tác
} as const satisfies Record<string, Rect>;

/** Những vùng giao diện không được che. */
export const ENCOUNTER_STAGE = {
  pokemon: { x: 336, y: 64, w: 288, h: 276 },  // đủ chỗ cho Pokémon nhảy
  mound: { x: 312, y: 300, w: 348, h: 112 },   // ụ cỏ và bóng của nó
  handBall: { x: 634, y: 328, w: 76, h: 88 },  // bóng đang cầm
} as const satisfies Record<string, Rect>;

/** Chỗ Pokémon đứng (groundY) và chỗ cầm bóng. */
export const ENCOUNTER_SPOT = { x: 480, y: 340 };
export const ENCOUNTER_HAND = { x: 672, y: 370, groundY: 408 };

export function overlaps(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}
