// Kích thước canvas và cách phóng vừa khít màn hình (giữ tỉ lệ 16:9).
import { VIEW } from '../config/view';

export const GAME_W = VIEW.width;
export const GAME_H = VIEW.height;

/** Chỗ dành cho khung động tác khi đặt cạnh hoặc dưới canvas (px thật, khớp với style.css). */
const SIDE_PANEL = 240;
const BELOW_PANEL = 280;

export interface StageLayout {
  zoom: number;
  mode: 'side' | 'below' | 'overlay';
}

/**
 * Canvas phóng vừa khít cửa sổ, giữ tỉ lệ 16:9 (hệ số không cần là số nguyên vì
 * canvas đã có 960×540 điểm ảnh, sprite tự phóng theo số nguyên bên trong).
 * Khung động tác ưu tiên đặt bên phải canvas để không che Pokémon: chịu thu canvas lại
 * miễn là canvas vẫn rộng ít nhất 960 px (ví dụ màn 1366×768 thì canvas còn khoảng 1,17 lần).
 * Chỉ khi cửa sổ quá nhỏ mới đặt dưới canvas hoặc đè lên góc.
 */
export function computeLayout(): StageLayout {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const fit = Math.min(w / GAME_W, h / GAME_H);
  if (w - GAME_W * fit >= SIDE_PANEL) return { zoom: fit, mode: 'side' };
  const side = Math.min((w - SIDE_PANEL) / GAME_W, h / GAME_H);
  if (side >= Math.min(1, fit) || side >= fit * 0.9) return { zoom: side, mode: 'side' };
  if (h - GAME_H * fit >= BELOW_PANEL) return { zoom: fit, mode: 'below' };
  return { zoom: fit, mode: 'overlay' };
}

/** Đặt biến CSS --z để #stage và lớp giao diện HTML khớp đúng với canvas. */
export function applyLayoutCss({ zoom, mode }: StageLayout) {
  const root = document.documentElement.style;
  root.setProperty('--z', String(zoom));
  document.body.classList.toggle('side-panel', mode === 'side');
  document.body.classList.toggle('below-panel', mode === 'below');
  // Khi đè lên canvas, thu nhỏ khung động tác theo cỡ canvas để không che quá nhiều
  const scale = mode === 'overlay' ? Math.min(1, Math.max(0.6, zoom / 1.3)) : 1;
  root.setProperty('--gp-scale', String(scale));
}
