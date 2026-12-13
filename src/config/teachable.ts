// Model Teachable Machine. modelUrl để trống thì game chỉ dùng bàn phím.
// './model/' là model đặt trong public/model/ (file tải về từ Teachable Machine, chạy không cần mạng).
// Có thể thay bằng link 'https://teachablemachine.withgoogle.com/models/MA_MODEL/' sau khi Upload.
import type { GestureLabel } from '../gesture/types';

export const TEACHABLE: {
  modelUrl: string;
  /** Tên class trên Teachable Machine -> nhãn trong game. Class đã đặt đúng tên nhãn thì không cần ghi. */
  classMap: Record<string, GestureLabel>;
} = {
  modelUrl: './model/',
  classMap: {
    'Gãi cằm': 'gai_cam',
    'Cụng tay/cầm bóng': 'cung_tay',
    'Thả bóng': 'xoe_tay',
    'Chọc má': 'choc_ma',
    'Ôm má': 'om_ma',
    'Nghỉ': 'khong_lam_gi',
    // Model "Vuốt Pokemon v3" chưa có class Xoa đầu: động tác này chỉ dùng phím 1.
  },
};
