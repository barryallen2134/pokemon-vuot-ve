// Nền và đồ vật vẽ bằng code (canvas 2D): đồng cỏ, cây, bụi, phòng, nền làm quen.
// Dùng seed cố định để bản đồ không đổi mỗi lần tải. Màu chỉ lấy từ src/config/palette.ts.
import type Phaser from 'phaser';
import { PALETTE as P, SHADOW_ALPHA } from '../config/palette';
import { MEADOW_LAYOUT as L, inPond } from '../config/meadowLayout';
import { VIEW, WORLD } from '../config/view';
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

type Ctx = CanvasRenderingContext2D;

function makeCanvas(w: number, h: number): [HTMLCanvasElement, Ctx] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function rect(ctx: Ctx, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function ellipse(ctx: Ctx, cx: number, cy: number, rx: number, ry: number, color: string) {
  ctx.fillStyle = color;
  for (let dy = -ry; dy <= ry; dy++) {
    const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy / (ry + 0.5)) ** 2)));
    ctx.fillRect(Math.round(cx - half), Math.round(cy + dy), half * 2 + 1, 1);
  }
}

// ---------------------------------------------------------------------------
// Đồng cỏ
// ---------------------------------------------------------------------------

export interface Obstacle {
  x: number;
  y: number;
  r: number;
}

const ART_MEADOW = {
  seed: 20261208,
  /** Đường mòn chạy ngang bản đồ. */
  pathY: (x: number) => 152 + 14 * Math.sin(x / 62 + 0.6),
  pathHalf: 9,
  /** Gốc cây (tọa độ chân). */
  trees: [
    { x: 22, y: 62, v: 0 }, { x: 54, y: 48, v: 1 }, { x: 34, y: 98, v: 1 },
    { x: 428, y: 56, v: 0 }, { x: 460, y: 80, v: 1 },
    { x: 300, y: 66, v: 1 },
    { x: 26, y: 252, v: 0 }, { x: 60, y: 266, v: 1 },
    { x: 446, y: 254, v: 1 }, { x: 214, y: 262, v: 0 },
  ],
  /** Bụi cỏ (tâm đáy), Eevee nấp sau các bụi này. */
  bushes: [
    { x: 124, y: 96 }, { x: 352, y: 214 }, { x: 98, y: 206 }, { x: 372, y: 110 },
  ],
  bounds: { left: 12, right: W - 12, top: 40, bottom: H - 8 },
};

const K = ART_SCALE;
const pt = <T extends { x: number; y: number }>(p: T): T => ({ ...p, x: p.x * K, y: p.y * K });
const box = (b: { left: number; right: number; top: number; bottom: number }) =>
  ({ left: b.left * K, right: b.right * K, top: b.top * K, bottom: b.bottom * K });

/** Bố cục đồng cỏ theo tọa độ canvas 960×540 (y là chỗ chân chạm đất). */
export const MEADOW = {
  pathY: (x: number) => ART_MEADOW.pathY(x / K) * K,
  pathHalf: ART_MEADOW.pathHalf * K,
  trees: ART_MEADOW.trees.map(pt),
  bushes: ART_MEADOW.bushes.map(pt),
  bounds: box(ART_MEADOW.bounds),
};

export function meadowObstacles(): Obstacle[] {
  return [
    ...MEADOW.trees.map((t) => ({ x: t.x, y: t.y - 2 * K, r: 9 * K })),
    ...MEADOW.bushes.map((b) => ({ x: b.x, y: b.y - 4 * K, r: 10 * K })),
  ];
}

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

function drawTree(variant: number): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(40, 50);
  const dark = variant ? P.treeDark : P.treeDark;
  const mid = variant ? P.treeDark : P.tree;
  const light = variant ? P.treeLight : P.treeLight;
  ctx.globalAlpha = SHADOW_ALPHA;
  ellipse(ctx, 20, 47, 12, 3, P.shadow);
  ctx.globalAlpha = 1;
  rect(ctx, 17, 30, 7, 17, P.trunk);
  rect(ctx, 21, 30, 3, 17, P.dirtEdge);
  rect(ctx, 15, 45, 11, 2, P.dirtEdge);
  ellipse(ctx, 20, 18, 18, 16, P.treeDark);
  ellipse(ctx, 20, 18, 17, 15, dark);
  ellipse(ctx, 19, 16, 15, 13, mid);
  ellipse(ctx, 14, 11, 7, 5, light);
  ellipse(ctx, 25, 9, 4, 3, light);
  ellipse(ctx, 26, 25, 8, 4, dark);
  rect(ctx, 11, 9, 2, 1, P.grassLight);
  rect(ctx, 23, 7, 2, 1, P.grassLight);
  return c;
}

function drawBush(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(30, 20);
  ctx.globalAlpha = SHADOW_ALPHA;
  ellipse(ctx, 15, 17, 13, 2, P.shadow);
  ctx.globalAlpha = 1;
  ellipse(ctx, 15, 11, 14, 8, P.treeDark);
  ellipse(ctx, 15, 11, 13, 7, P.treeDark);
  ellipse(ctx, 10, 9, 6, 4, P.tree);
  ellipse(ctx, 20, 8, 5, 4, P.tree);
  ellipse(ctx, 9, 7, 3, 1, P.grassLight);
  ellipse(ctx, 19, 6, 2, 1, P.grassLight);
  rect(ctx, 6, 13, 1, 1, P.flowerPink);
  rect(ctx, 22, 12, 1, 1, P.flowerPink);
  rect(ctx, 15, 14, 1, 1, P.flowerPink);
  return c;
}

// ---------------------------------------------------------------------------
// Phòng ở nhà
// ---------------------------------------------------------------------------

const ART_ROOM = {
  wallBottom: 66,
  rug: { x: 186, y: 136, w: 188, h: 84 },
  bed: { x: 388, y: 52, w: 80, h: 100 },
  plant: { x: 26, y: 84, r: 11 },
  bounds: { left: 14, right: W - 14, top: 84, bottom: H - 8 },
};

const rectK = (r: { x: number; y: number; w: number; h: number }) => ({ x: r.x * K, y: r.y * K, w: r.w * K, h: r.h * K });

/** Bố cục phòng theo tọa độ canvas 960×540. */
export const ROOM = {
  wallBottom: ART_ROOM.wallBottom * K,
  rug: rectK(ART_ROOM.rug),
  bed: rectK(ART_ROOM.bed),
  plant: { x: ART_ROOM.plant.x * K, y: ART_ROOM.plant.y * K, r: ART_ROOM.plant.r * K },
  bounds: box(ART_ROOM.bounds),
};

export function roomRugCenter() {
  return { x: ROOM.rug.x + ROOM.rug.w / 2, y: ROOM.rug.y + ROOM.rug.h / 2 + 12 };
}

function drawRoom(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(W, H);
  const rand = mulberry32(42);
  const wb = ART_ROOM.wallBottom;

  // Tường giấy dán sọc
  rect(ctx, 0, 0, W, wb, P.wall);
  for (let x = 0; x < W; x += 14) rect(ctx, x, 0, 5, wb, P.wallSide);
  for (let x = 7; x < W; x += 28) for (let y = 8; y < wb - 8; y += 16) rect(ctx, x, y, 1, 1, P.wallSide);
  rect(ctx, 0, 0, W, 3, P.dirtEdge);
  rect(ctx, 0, wb - 6, W, 6, P.dirtEdge);
  rect(ctx, 0, wb - 6, W, 1, P.dirtFront);

  // Sàn gỗ
  const planks = [P.floorLight, P.floorDark, P.floorLight];
  for (let y = wb, row = 0; y < H; y += 9, row++) {
    rect(ctx, 0, y, W, 9, planks[row % planks.length]);
    rect(ctx, 0, y, W, 1, P.dirtEdge);
    rect(ctx, 0, y + 1, W, 1, P.wall);
    let x = Math.floor(rand() * 60);
    while (x < W) {
      rect(ctx, x, y + 1, 1, 8, P.dirtEdge);
      x += 56 + Math.floor(rand() * 40);
    }
    for (let i = 0; i < 6; i++) rect(ctx, Math.floor(rand() * W), y + 3 + Math.floor(rand() * 4), 3, 1, P.floorDark);
  }

  // Cửa sổ
  const wx = 262, wy = 9, ww = 76, wh = 42;
  rect(ctx, wx - 3, wy - 3, ww + 6, wh + 6, P.trunk);
  rect(ctx, wx, wy, ww, wh, P.skyHorizon);
  rect(ctx, wx, wy + wh / 2, ww, wh / 2, P.skyTop);
  ellipse(ctx, wx + 20, wy + 12, 9, 3, P.cloud);
  ellipse(ctx, wx + 28, wy + 10, 6, 3, P.cloud);
  ellipse(ctx, wx + 56, wy + 28, 7, 2, P.cloud);
  rect(ctx, wx + ww / 2 - 1, wy, 3, wh, P.trunk);
  rect(ctx, wx, wy + wh / 2 - 1, ww, 3, P.trunk);
  rect(ctx, wx - 6, wy + wh + 2, ww + 12, 4, P.dirtEdge);
  rect(ctx, wx - 6, wy + wh + 2, ww + 12, 1, P.floorDark);

  // Tranh treo tường
  rect(ctx, 150, 14, 44, 30, P.trunk);
  rect(ctx, 153, 17, 38, 24, P.grassLight);
  rect(ctx, 153, 17, 38, 12, P.skyHorizon);
  ellipse(ctx, 166, 33, 12, 7, P.tree);
  ellipse(ctx, 182, 34, 10, 5, P.water);
  rect(ctx, 183, 20, 4, 4, P.flowerYellow);

  // Kệ sách nhỏ
  rect(ctx, 72, 22, 50, 4, P.dirtEdge);
  const books = [P.rug, P.rug, P.flowerYellow, P.tree, P.uiSecondary];
  for (let i = 0, x = 76; i < 7; i++) {
    const bw = 4 + (i % 3);
    const bh = 12 + ((i * 5) % 5);
    rect(ctx, x, 22 - bh, bw, bh, books[i % books.length]);
    x += bw + 1;
  }

  // Thảm
  const { x: rx, y: ry, w: rw, h: rh } = ART_ROOM.rug;
  ctx.globalAlpha = SHADOW_ALPHA;
  rect(ctx, rx + 2, ry + 3, rw, rh, P.shadow);
  ctx.globalAlpha = 1;
  rect(ctx, rx, ry, rw, rh, P.rug);
  rect(ctx, rx + 4, ry + 4, rw - 8, rh - 8, P.rugPattern);
  rect(ctx, rx + 8, ry + 8, rw - 16, rh - 16, P.rug);
  rect(ctx, rx + 10, ry + 10, rw - 20, rh - 20, P.rugPattern);
  for (let x = rx + 18; x < rx + rw - 14; x += 16) {
    for (let y = ry + 18; y < ry + rh - 14; y += 16) {
      rect(ctx, x + 2, y, 1, 1, P.flowerYellow);
      rect(ctx, x + 1, y + 1, 3, 1, P.flowerYellow);
      rect(ctx, x, y + 2, 5, 1, P.flowerYellow);
      rect(ctx, x + 1, y + 3, 3, 1, P.flowerYellow);
      rect(ctx, x + 2, y + 4, 1, 1, P.flowerYellow);
    }
  }
  for (let y = ry + 2; y < ry + rh - 2; y += 3) {
    rect(ctx, rx - 3, y, 3, 1, P.cloud);
    rect(ctx, rx + rw, y, 3, 1, P.cloud);
  }

  // Giường
  const b = ART_ROOM.bed;
  ctx.globalAlpha = SHADOW_ALPHA;
  rect(ctx, b.x + 3, b.y + 6, b.w, b.h, P.shadow);
  ctx.globalAlpha = 1;
  rect(ctx, b.x, b.y, b.w, b.h, P.trunk);
  rect(ctx, b.x, b.y, b.w, 12, P.dirtEdge);
  rect(ctx, b.x + 2, b.y + 2, b.w - 4, 3, P.dirtFront);
  rect(ctx, b.x + 4, b.y + 12, b.w - 8, b.h - 16, P.cloud);
  rect(ctx, b.x + 10, b.y + 15, b.w - 20, 14, P.cloudShade);
  rect(ctx, b.x + 10, b.y + 28, b.w - 20, 1, P.mountain);
  rect(ctx, b.x + 4, b.y + 38, b.w - 8, b.h - 42, P.rug);
  rect(ctx, b.x + 4, b.y + 38, b.w - 8, 4, P.skyTop);
  for (let x = b.x + 10; x < b.x + b.w - 8; x += 12) rect(ctx, x, b.y + 50, 6, 1, P.uiBorder);
  rect(ctx, b.x + 4, b.y + b.h - 6, b.w - 8, 2, P.uiBorder);

  // Chậu cây
  const p = ART_ROOM.plant;
  ellipse(ctx, p.x, p.y - 14, 12, 10, P.treeDark);
  ellipse(ctx, p.x - 4, p.y - 18, 7, 6, P.treeDark);
  ellipse(ctx, p.x + 5, p.y - 12, 6, 5, P.tree);
  rect(ctx, p.x - 7, p.y - 6, 14, 12, P.dirtFront);
  rect(ctx, p.x - 8, p.y - 7, 16, 3, P.floorDark);
  rect(ctx, p.x + 3, p.y - 4, 3, 9, P.dirtEdge);
  return c;
}

// ---------------------------------------------------------------------------
// Nền màn làm quen
// ---------------------------------------------------------------------------

function drawEncounter(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(W, H);
  const rand = mulberry32(777);
  drawGrass(ctx, rand, W, H, 2);
  // Khoảng đất trống giữa màn
  ellipse(ctx, 240, 168, 118, 34, P.grassDark);
  ellipse(ctx, 240, 166, 112, 31, P.grassLight);
  ellipse(ctx, 240, 165, 100, 26, P.grassLight);
  for (let i = 0; i < 50; i++) {
    const a = rand() * Math.PI * 2;
    const r = Math.sqrt(rand());
    rect(ctx, 240 + Math.cos(a) * 96 * r, 165 + Math.sin(a) * 24 * r, 2, 1, P.treeLight);
  }
  // Bụi cây viền màn
  const bushes: [number, number, number][] = [
    [10, 40, 30], [60, 22, 26], [470, 46, 30], [420, 20, 24], [6, 250, 28], [474, 256, 30],
  ];
  for (const [x, y, r] of bushes) {
    ellipse(ctx, x, y, r + 1, Math.round(r * 0.6) + 1, P.treeDark);
    ellipse(ctx, x, y, r, Math.round(r * 0.6), P.treeDark);
    ellipse(ctx, x - r / 3, y - r / 5, r / 2, r / 4, P.tree);
  }
  for (let i = 0; i < 18; i++) {
    const x = Math.round(rand() * W);
    const y = Math.round(30 + rand() * (H - 40));
    if (Math.abs(x - 240) < 120 && Math.abs(y - 166) < 40) continue;
    drawFlower(ctx, x, y, rand() < 0.5 ? P.cloud : P.flowerPink);
  }
  return c;
}

/** Bóng đổ hình elip dưới chân Pokémon. */
function drawShadow(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(20, 7);
  ellipse(ctx, 10, 3, 9, 3, P.shadow);
  return c;
}

// ---------------------------------------------------------------------------
// Đồng cỏ rộng WORLD.width (tạm thời phẳng; Bước 5 thay bằng nhiều lớp)
// ---------------------------------------------------------------------------

/** Mỗi điểm ảnh nền đồng cỏ rộng 4 px trên canvas. */
export const WORLD_PIXEL = 4;

function drawMeadowWorld(): HTMLCanvasElement {
  const K4 = WORLD_PIXEL;
  const w = WORLD.width / K4;
  const h = VIEW.height / K4;
  const horizon = Math.round(WORLD.horizonY / K4);
  const [c, ctx] = makeCanvas(w, h);
  const rand = mulberry32(L.seed);
  rect(ctx, 0, 0, w, horizon, P.skyTop);
  rect(ctx, 0, Math.round(horizon * 0.6), w, horizon, P.skyHorizon);
  rect(ctx, 0, horizon, w, h - horizon, P.grass);
  for (let i = 0; i < 120; i++) {
    ellipse(ctx, rand() * w, horizon + 4 + rand() * (h - horizon), 6 + rand() * 14, 2 + rand() * 4, rand() < 0.5 ? P.grassLight : P.grassDark);
  }
  // Đường mòn
  for (let x = 0; x < w; x++) {
    const cy = L.pathY(x * K4) / K4;
    const half = L.pathHalf / K4;
    rect(ctx, x, Math.round(cy - half), 1, Math.round(half * 2), P.path);
    rect(ctx, x, Math.round(cy + half) - 1, 1, 1, P.pathEdge);
  }
  // Ao
  const p = L.pond;
  ellipse(ctx, p.x / K4, p.y / K4, p.rx / K4 + 1, p.ry / K4 + 1, P.dirtEdge);
  ellipse(ctx, p.x / K4, p.y / K4, p.rx / K4, p.ry / K4, P.water);
  // Bậc đất
  for (const b of L.blocks) {
    rect(ctx, b.x0 / K4, b.y0 / K4, (b.x1 - b.x0) / K4, (b.y1 - b.y0) / K4, P.grassLight);
    rect(ctx, b.x0 / K4, b.y1 / K4, (b.x1 - b.x0) / K4, b.face / K4, P.dirtFront);
  }
  // Hoa
  for (let i = 0; i < 90; i++) {
    const x = Math.floor(rand() * w);
    const y = horizon + 3 + Math.floor(rand() * (h - horizon - 3));
    if (inPond(x * K4, y * K4, 12)) continue;
    rect(ctx, x, y, 1, 1, [P.flowerPink, P.flowerYellow, P.flowerWhite][i % 3]);
  }
  return c;
}

export function registerBackdrops(textures: Phaser.Textures.TextureManager) {
  const add = (key: string, canvas: HTMLCanvasElement) => {
    if (!textures.exists(key)) textures.addCanvas(key, canvas);
  };
  add('bg:meadow', drawMeadow());
  add('bg:meadowWorld', drawMeadowWorld());
  add('bg:room', drawRoom());
  add('bg:encounter', drawEncounter());
  add('obj:tree0', drawTree(0));
  add('obj:tree1', drawTree(1));
  add('obj:bush', drawBush());
  add('obj:shadow', drawShadow());
}
