// Tên tiếng Việt của 7 nhãn động tác, dùng cho chữ hiện cho người chơi trong khung động tác.
// Nhãn gốc (xoa_dau, khong_lam_gi...) chỉ hiện ở phòng thử sprite ?lab=1.
import type { GestureLabel } from './types';

export const GESTURE_NAMES: Record<GestureLabel, string> = {
  xoa_dau: 'Xoa đầu',
  gai_cam: 'Gãi cằm',
  choc_ma: 'Chọc má',
  om_ma: 'Ôm má',
  cung_tay: 'Cụng tay',
  xoe_tay: 'Xòe tay',
  khong_lam_gi: 'Chưa có',
};
