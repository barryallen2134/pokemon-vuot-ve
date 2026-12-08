// src/config/view.ts
export const VIEW = { width: 960, height: 540 };
export const WORLD = { width: 1920, horizonY: 190, minGroundY: 235, maxGroundY: 500 };

// Cỡ phóng luôn là số nguyên để pixel không bị méo.
export const SCALE = { encounter: 6, homeRoom: 4, homeSelected: 6, portrait: 4 };
export const MIN_HIT_SIZE = 96;

const BAND_SCALES = [3, 4, 5]; // xa, giữa, gần
const BAND_EDGES = [300, 400]; // ranh giới theo groundY
const HYSTERESIS = 12;         // tránh nhảy cỡ liên tục khi đứng sát ranh giới

/** Con ở xa nhỏ hơn, con ở gần to hơn. Truyền cỡ hiện tại để chống nhấp nháy. */
export function depthScale(groundY: number, current?: number): number {
  let band = BAND_EDGES.filter((edge) => groundY >= edge).length;
  const now = current === undefined ? -1 : BAND_SCALES.indexOf(current);
  if (now >= 0 && band > now && groundY - BAND_EDGES[band - 1] < HYSTERESIS) band -= 1;
  else if (now >= 0 && band < now && BAND_EDGES[band] - groundY < HYSTERESIS) band += 1;
  return BAND_SCALES[band];
}

/** Trong sprite PMD, chân chạm đất ở dưới tâm khung 4 px. lift là độ cao khi bay. */
export function spriteY(groundY: number, scale: number, lift = 0): number {
  return Math.round(groundY - 4 * scale - lift);
}

/** Bóng nằm tại groundY, nhỏ và nhạt dần khi con vật bay cao. */
export function shadowFor(scale: number, lift = 0) {
  const k = Math.max(0.5, 1 - lift / 160);
  return { width: Math.round(14 * scale * k), height: Math.round(5 * scale * k), alpha: 0.28 * k };
}
