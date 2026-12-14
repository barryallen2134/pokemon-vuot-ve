// Bố cục màn Ở nhà, tọa độ logic 960x540. Sửa vị trí chỉ ở file này.
import type { Rect } from './encounterLayout';

export const HOME_UI = {
  title: { x: 12, y: 10, w: 300, h: 46 },     // "Nhà của bạn" và số bạn
  menu: { x: 324, y: 10, w: 624, h: 52 },     // Album, Ra đồng cỏ, Menu, Âm
  // Hai khung bên trái chỉ hiện khi đã chọn một bạn
  card: { x: 12, y: 70, w: 248, h: 222 },     // ảnh, tên, tim, cấp, quà tiếp theo, dòng tiến hóa, nút thả ra
  gesture: { x: 12, y: 304, w: 248, h: 218 }, // khung "Đang nhận" và nút động tác
  // Chỉ hiện khi chưa chọn bạn nào
  hint: { x: 12, y: 494, w: 560, h: 36 },
  // Nút DEMO +1 TIM: chỉ có khi chạy npm run dev với ?debug=1 (docs/TIEN-HOA.md)
  debug: { x: 788, y: 482, w: 160, h: 46 },
} as const satisfies Record<string, Rect>;

/**
 * Vùng con được chọn chiếm khi đứng giữa thảm, phóng 6 lần, gồm cả lúc nhảy (đo từ sprite thật:
 * Charmander nhảy cao nhất tới y = 128). Khung giao diện không được che vùng này.
 */
export const HOME_STAGE = {
  selected: { x: 352, y: 124, w: 246, h: 410 },
} as const satisfies Record<string, Rect>;
