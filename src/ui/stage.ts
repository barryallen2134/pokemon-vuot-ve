// Kích thước canvas và cách phóng vừa khít màn hình (giữ tỉ lệ 16:9).
import { VIEW } from '../config/view';

export const GAME_W = VIEW.width;
export const GAME_H = VIEW.height;

/** Chỗ dành cho khung động tác khi đặt cạnh hoặc dưới canvas (px thật). */
const SIDE_PANEL = 200;
const BELOW_PANEL = 260;

export interface StageLayout {
  zoom: number;
  mode: 'side' | 'below' | 'overlay';
}

/**
 * Canvas phóng vừa khít cửa sổ, giữ tỉ lệ 16:9 (hệ số không cần là số nguyên vì
 * canvas đã có 960×540 điểm ảnh, sprite tự phóng theo số nguyên bên trong).
 * Nếu cửa sổ dư chỗ bên phải hoặc bên dưới thì chừa chỗ cho khung động tác.
 */
export function computeLayout(): StageLayout {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const fit = Math.min(w / GAME_W, h / GAME_H);
  if (w - GAME_W * fit >= SIDE_PANEL) return { zoom: fit, mode: 'side' };
  const side = Math.min((w - SIDE_PANEL) / GAME_W, h / GAME_H);
  if (side >= fit * 0.9) return { zoom: side, mode: 'side' };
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
