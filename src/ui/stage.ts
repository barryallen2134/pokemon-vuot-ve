// Kích thước canvas và phóng to theo số nguyên.
export const GAME_W = 480;
export const GAME_H = 270;

/**
 * Hệ số phóng tính theo điểm ảnh thật của màn hình, để hình pixel luôn nét
 * kể cả khi Windows đặt tỉ lệ 125% hay 150%.
 */
export function computeZoom(): number {
  const dpr = window.devicePixelRatio || 1;
  const fit = Math.min((window.innerWidth * dpr) / GAME_W, (window.innerHeight * dpr) / GAME_H);
  const devicePixels = Math.max(1, Math.floor(fit));
  return devicePixels / dpr;
}

/** Đặt biến CSS --z để lớp giao diện HTML phóng to đúng bằng canvas. */
export function applyZoomCss(zoom: number) {
  document.documentElement.style.setProperty('--z', String(zoom));
  // Khung động tác: đủ chỗ thì đặt bên phải hoặc bên dưới canvas, không thì đè lên góc phải dưới
  const freeX = window.innerWidth - GAME_W * zoom;
  const freeY = window.innerHeight - GAME_H * zoom;
  const side = freeX >= 200;
  const below = !side && freeY >= 260;
  document.body.classList.toggle('side-panel', side);
  document.body.classList.toggle('below-panel', below);
  // Khi đè lên canvas, thu nhỏ khung theo cỡ canvas để không che quá nhiều
  const scale = side || below ? 1 : Math.min(1, Math.max(0.6, zoom / 2.6));
  document.documentElement.style.setProperty('--gp-scale', String(scale));
}
