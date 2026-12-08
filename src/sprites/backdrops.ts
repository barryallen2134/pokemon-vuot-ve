// Hàm vẽ pixel dùng chung (canvas 2D), nền đồng cỏ phẳng cho Tiêu đề và Credits, bóng đổ dưới chân.
// Đồng cỏ 2.5D ở meadowArt.ts, phòng ở roomArt.ts.
// Dùng seed cố định để bản đồ không đổi mỗi lần tải. Màu chỉ lấy từ src/config/palette.ts.
import type Phaser from 'phaser';
import { PALETTE as P } from '../config/palette';
/** Nền vẽ ở cỡ 480×270 rồi phóng ART_SCALE lần khi hiện lên canvas 960×540. */
export const ART_SCALE = 2;
const W = 480;
const H = 270;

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

// ---------------------------------------------------------------------------
// Đồng cỏ
// ---------------------------------------------------------------------------

const ART_MEADOW = {
  seed: 20261208,
  /** Đường mòn chạy ngang bản đồ. */
  pathY: (x: number) => 152 + 14 * Math.sin(x / 62 + 0.6),
  pathHalf: 9,
};

function drawGrass(ctx: Ctx, rand: () => number, w: number, h: number, scale = 1) {
  rect(ctx, 0, 0, w, h, P.grass);
  for (let i = 0; i < 46; i++) {
    const c = rand() < 0.5 ? P.grassLight : P.grassDark;
    ellipse(ctx, rand() * w, rand() * h, 16 + rand() * 40, 6 + rand() * 14, c);
  }
  const tufts = Math.round((w * h) / (140 * scale * scale));
  for (let i = 0; i < tufts; i++) {
    const x = Math.floor(rand() * w);
    const y = Math.floor(rand() * h);
    const c = rand() < 0.6 ? P.treeDark : P.grassLight;
    rect(ctx, x, y, scale, scale, c);
    rect(ctx, x + 2 * scale, y, scale, scale, c);
    rect(ctx, x + scale, y - scale, scale, scale, c);
  }
}

function drawFlower(ctx: Ctx, x: number, y: number, petal: string) {
  rect(ctx, x, y - 1, 1, 1, petal);
  rect(ctx, x - 1, y, 1, 1, petal);
  rect(ctx, x + 1, y, 1, 1, petal);
  rect(ctx, x, y + 1, 1, 1, petal);
  rect(ctx, x, y, 1, 1, P.flowerYellow);
}

function drawMeadow(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(W, H);
  const rand = mulberry32(ART_MEADOW.seed);
  drawGrass(ctx, rand, W, H);

  // Đường mòn
  for (let x = 0; x < W; x++) {
    const cy = ART_MEADOW.pathY(x);
    const jitterTop = rand() < 0.25 ? 1 : 0;
    const jitterBot = rand() < 0.25 ? 1 : 0;
    const top = Math.round(cy - ART_MEADOW.pathHalf) + jitterTop;
    const bot = Math.round(cy + ART_MEADOW.pathHalf) - jitterBot;
    rect(ctx, x, top, 1, bot - top, P.path);
    rect(ctx, x, top, 1, 1, P.pathEdge);
    rect(ctx, x, bot - 1, 1, 1, P.pathEdge);
    if (rand() < 0.12) rect(ctx, x, top + 2 + Math.floor(rand() * (bot - top - 4)), 1, 1, P.pathEdge);
  }
  for (let i = 0; i < 40; i++) {
    const x = Math.floor(rand() * W);
    const y = Math.round(ART_MEADOW.pathY(x) + (rand() - 0.5) * ART_MEADOW.pathHalf * 1.4);
    rect(ctx, x, y, 2, 1, P.flowerWhite);
    rect(ctx, x, y + 1, 2, 1, P.pathEdge);
  }

  // Hoa mọc thành cụm, tránh đường mòn
  const petals = [P.cloud, P.cloud, P.flowerPink, P.skyHorizon, P.flowerYellow];
  for (let cluster = 0; cluster < 26; cluster++) {
    const cx = 10 + rand() * (W - 20);
    const cy = 30 + rand() * (H - 40);
    const color = petals[Math.floor(rand() * petals.length)];
    for (let i = 0; i < 3 + Math.floor(rand() * 4); i++) {
      const x = Math.round(cx + (rand() - 0.5) * 22);
      const y = Math.round(cy + (rand() - 0.5) * 12);
      if (Math.abs(y - ART_MEADOW.pathY(x)) < ART_MEADOW.pathHalf + 3) continue;
      drawFlower(ctx, x, y, color);
    }
  }
  return c;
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
  add('bg:meadow', drawMeadow());
  add('obj:shadow', drawShadow());
}
