// Kích thước canvas và cách phóng vừa khít màn hình (giữ tỉ lệ 16:9).
import { VIEW } from '../config/view';

export const GAME_W = VIEW.width;
export const GAME_H = VIEW.height;

/** Chỗ dành cho khung động tác khi đặt cạnh hoặc dưới canvas (px thật, khớp với style.css). */
const SIDE_PANEL = 240;
const BELOW_PANEL = 280;

export interface StageLayout {
  zoom: number;
  /**
   * none: khung động tác đang ẩn, canvas chiếm trọn cửa sổ.
   * dock: khung nằm trong canvas (màn Làm quen), canvas cũng chiếm trọn cửa sổ.
   */
  mode: 'none' | 'side' | 'dock' | 'below' | 'overlay';
}

/** Khung động tác đang ẩn, nằm cạnh canvas hay nằm trong canvas. */
function panelState(): 'hidden' | 'side' | 'dock' {
  const panel = document.getElementById('gesture-panel');
  if (!panel?.classList.contains('show')) return 'hidden';
  return panel.dataset.placement === 'dock' ? 'dock' : 'side';
}

/**
 * Canvas phóng vừa khít cửa sổ, giữ tỉ lệ 16:9 (hệ số không cần là số nguyên vì
 * canvas đã có 960×540 điểm ảnh, sprite tự phóng theo số nguyên bên trong).
 * Khung động tác ưu tiên đặt bên phải canvas để không che Pokémon: chịu thu canvas lại
 * miễn là canvas vẫn rộng ít nhất 960 px (ví dụ màn 1366×768 thì canvas còn khoảng 1,17 lần).
 * Chỉ khi cửa sổ quá nhỏ mới đặt dưới canvas hoặc đè lên góc.
 * Màn nào không có khung động tác thì không chừa chỗ: canvas to hết cỡ, nằm giữa cửa sổ.
 */
export function computeLayout(panel = panelState()): StageLayout {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const fit = Math.min(w / GAME_W, h / GAME_H);
  if (panel === 'hidden') return { zoom: fit, mode: 'none' };
  if (panel === 'dock') {
    // Cửa sổ dọc còn dư chỗ phía dưới thì đặt khung dưới canvas cho to, không che cảnh
    if (h - GAME_H * fit >= BELOW_PANEL) return { zoom: fit, mode: 'below' };
    return { zoom: fit, mode: 'dock' };
  }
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
  document.body.classList.toggle('dock-panel', mode === 'dock');
  // Khi đè lên canvas, thu nhỏ khung động tác theo cỡ canvas để không che quá nhiều
  const scale = mode === 'overlay' ? Math.min(1, Math.max(0.6, zoom / 1.3)) : 1;
  root.setProperty('--gp-scale', String(scale));
}

let afterLayout: () => void = () => {};

/** main.ts đăng ký việc cần làm sau khi đổi bố cục (báo Phaser đo lại canvas). */
export function onLayoutChange(fn: () => void) {
  afterLayout = fn;
}

/** Tính lại bố cục theo cửa sổ và việc khung động tác đang hiện hay ẩn. */
export function relayout() {
  applyLayoutCss(computeLayout());
  afterLayout();
}
