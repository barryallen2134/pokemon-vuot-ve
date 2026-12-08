// Hàm vẽ pixel dùng chung (canvas 2D) và bóng đổ dưới chân.
// Đồng cỏ 2.5D ở meadowArt.ts, phòng ở roomArt.ts.
// Dùng seed cố định để bản đồ không đổi mỗi lần tải. Màu chỉ lấy từ src/config/palette.ts.
import type Phaser from 'phaser';
import { PALETTE as P } from '../config/palette';

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type Ctx = CanvasRenderingContext2D;

export function makeCanvas(w: number, h: number): [HTMLCanvasElement, Ctx] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

export function rect(ctx: Ctx, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

export function ellipse(ctx: Ctx, cx: number, cy: number, rx: number, ry: number, color: string) {
  ctx.fillStyle = color;
  for (let dy = -ry; dy <= ry; dy++) {
    const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy / (ry + 0.5)) ** 2)));
    ctx.fillRect(Math.round(cx - half), Math.round(cy + dy), half * 2 + 1, 1);
  }
}

/** Bóng đổ hình elip dưới chân Pokémon. */
function drawShadow(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(20, 7);
  ellipse(ctx, 10, 3, 9, 3, P.shadow);
  return c;
}

export function registerBackdrops(textures: Phaser.Textures.TextureManager) {
  const add = (key: string, canvas: HTMLCanvasElement) => {
    if (!textures.exists(key)) textures.addCanvas(key, canvas);
  };
  add('obj:shadow', drawShadow());
}
