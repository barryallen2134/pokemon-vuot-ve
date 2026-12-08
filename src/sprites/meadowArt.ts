// Đồng cỏ 2.5D (docs/UPGRADE.md mục 4, Bước 5): mỗi lớp vẽ một lần vào texture lúc khởi động,
// theo lưới WORLD_PIXEL px, seed cố định. Màu chỉ lấy từ src/config/palette.ts.
// Nắng chiếu từ trên bên trái: cạnh trái trên sáng, bóng đổ về phải dưới.
import type Phaser from 'phaser';
import { MEADOW_LAYOUT as L, inPond, type Block } from '../config/meadowLayout';
import { PALETTE as P, SHADOW_ALPHA } from '../config/palette';
import { VIEW, WORLD } from '../config/view';
import { ENCOUNTER_SPOT } from '../config/encounterLayout';
import { ellipse, makeCanvas, mulberry32, rect, type Ctx } from './backdrops';

/** Mỗi điểm ảnh của nền đồng cỏ rộng 4 px trên canvas. */
export const WORLD_PIXEL = 4;
const G = WORLD_PIXEL;

/** Hàng (theo lưới) bắt đầu lớp mặt đất, ngay dưới chân trời. */
const GROUND_ROW = Math.floor(WORLD.horizonY / G);
/** y (px) của mép trên texture mặt đất. */
export const GROUND_TOP = GROUND_ROW * G;
/** Cỏ sát màn hình cao tối đa 40 px. */
export const FRONT_GRASS_H = 40;

/** Lớp có tốc độ cuộn s phải rộng ít nhất VIEW.width + (WORLD.width - VIEW.width) * s. */
export function layerWidth(s: number): number {
  return VIEW.width + (WORLD.width - VIEW.width) * s;
}
const cols = (s: number) => Math.ceil(layerWidth(s) / G);

/** Tô một điểm với độ trong suốt của bóng. */
function shade(ctx: Ctx, draw: () => void) {
  ctx.globalAlpha = SHADOW_ALPHA;
  draw();
  ctx.globalAlpha = 1;
}

/** Hai màu xen kẽ kiểu bàn cờ, dùng cho vùng chuyển màu. */
function dither(ctx: Ctx, x: number, y: number, w: number, h: number, a: string, b: string, density = 0.5) {
  for (let yy = y; yy < y + h; yy++) {
    for (let xx = x; xx < x + w; xx++) {
      const bayer = [0, 0.5, 0.75, 0.25][(xx & 1) + ((yy & 1) << 1)];
      rect(ctx, xx, yy, 1, 1, bayer < density ? b : a);
    }
  }
}

// ---------------------------------------------------------------------------
// Lớp xa: trời, mây, núi, đồi
// ---------------------------------------------------------------------------

function drawSky(): HTMLCanvasElement {
  const w = cols(L.parallax.sky);
  const h = GROUND_ROW + 4;
  const [c, ctx] = makeCanvas(w, h);
  const a = Math.round(h * 0.35);
  const b = Math.round(h * 0.6);
  rect(ctx, 0, 0, w, a, P.skyTop);
  for (let y = a; y < b; y++) dither(ctx, 0, y, w, 1, P.skyTop, P.skyHorizon, (y - a + 0.5) / (b - a));
  rect(ctx, 0, b, w, h - b, P.skyHorizon);
  return c;
}

/** Mây: texture lặp ngang được (vẽ mỗi đám hai lần ở hai đầu) để trôi bằng TileSprite. */
function drawClouds(): HTMLCanvasElement {
  const w = cols(L.parallax.clouds);
  const h = 30;
  const [c, ctx] = makeCanvas(w, h);
  const rand = mulberry32(L.seed + 1);
  const clouds = Array.from({ length: 6 }, (_, i) => ({
    x: (i + rand() * 0.6) * (w / 6),
    y: 5 + rand() * 16,
    size: 0.7 + rand() * 0.6,
  }));
  for (const cl of clouds) {
    for (const off of [-w, 0, w]) {
      const x = cl.x + off;
      const s = cl.size;
      const puffs = [
        { dx: -9, dy: 1, rx: 7, ry: 4 },
        { dx: 0, dy: -2, rx: 9, ry: 6 },
        { dx: 9, dy: 0, rx: 7, ry: 5 },
        { dx: 3, dy: 3, rx: 12, ry: 3 },
      ];
      for (const p of puffs) ellipse(ctx, x + p.dx * s + 1, cl.y + p.dy * s + 1, p.rx * s, p.ry * s, P.cloudShade);
      for (const p of puffs) ellipse(ctx, x + p.dx * s, cl.y + p.dy * s, p.rx * s, p.ry * s, P.cloud);
    }
  }
  return c;
}

function drawMountains(): HTMLCanvasElement {
  const w = cols(L.parallax.mountains);
  const h = GROUND_ROW + 2;
  const [c, ctx] = makeCanvas(w, h);
  const rand = mulberry32(L.seed + 2);
  const base = h;
  const peaks = Array.from({ length: 7 }, (_, i) => ({ x: (i + 0.2 + rand() * 0.6) * (w / 7), top: 14 + rand() * 14 }));
  for (let x = 0; x < w; x++) {
    let best = base;
    let lit = true;
    for (const pk of peaks) {
      const y = pk.top + Math.abs(x - pk.x) * 0.8;
      if (y < best) {
        best = y;
        lit = x <= pk.x;
      }
    }
    const top = Math.round(best);
    rect(ctx, x, top, 1, base - top, lit ? P.mountain : P.mountainShade);
  }
  // Tuyết trên các đỉnh cao, chỉ phía được nắng
  for (const pk of peaks) {
    if (pk.top > 20) continue;
    for (let dy = 0; dy < 4; dy++) {
      const half = Math.round(dy * 1.25);
      rect(ctx, Math.round(pk.x) - half, Math.round(pk.top) + dy, half + 1, 1, P.cloud);
    }
  }
  return c;
}

function drawHills(): HTMLCanvasElement {
  const w = cols(L.parallax.hills);
  const h = GROUND_ROW + 3;
  const [c, ctx] = makeCanvas(w, h);
  const rand = mulberry32(L.seed + 3);
  const bumps = Array.from({ length: 9 }, (_, i) => ({ x: (i + rand()) * (w / 9), r: 22 + rand() * 18, hgt: 8 + rand() * 8 }));
  const surface = (x: number) => {
    let best = h;
    let slope = 0;
    for (const b of bumps) {
      const d = (x - b.x) / b.r;
      if (Math.abs(d) >= 1) continue;
      const y = h - 4 - b.hgt * Math.sqrt(1 - d * d);
      if (y < best) {
        best = y;
        slope = d;
      }
    }
    return { y: Math.round(Math.min(best, h - 3)), slope };
  };
  for (let x = 0; x < w; x++) {
    const { y, slope } = surface(x);
    rect(ctx, x, y, 1, h - y, slope > 0.35 ? P.hillShade : P.hill);
    rect(ctx, x, y, 1, 1, slope > 0.35 ? P.hill : P.grassLight);
  }
  // Cây nhỏ xa xa trên đồi
  for (let i = 0; i < 22; i++) {
    const x = Math.floor(rand() * w);
    const y = surface(x).y + 1 + Math.floor(rand() * 3);
    rect(ctx, x, y - 2, 2, 2, P.tree);
    rect(ctx, x, y - 2, 1, 1, P.treeLight);
    rect(ctx, x + 1, y - 1, 1, 1, P.treeDark);
  }
  return c;
}

// ---------------------------------------------------------------------------
// Mặt đất (tốc độ 1): cỏ, đường mòn, ao, bậc đất, đá, hoa
// ---------------------------------------------------------------------------

function drawGround(): HTMLCanvasElement {
  const w = cols(L.parallax.ground);
  const h = Math.ceil((VIEW.height - GROUND_TOP) / G);
  const [c, ctx] = makeCanvas(w, h);
  const rand = mulberry32(L.seed);
  const row = (worldY: number) => Math.round((worldY - GROUND_TOP) / G);
  const worldY = (r: number) => GROUND_TOP + r * G;

  // Nền: xa nhạt, gần đậm, chuyển màu bằng dither
  const r1 = row(250);
  const r2 = row(278);
  const r3 = row(440);
  const r4 = row(476);
  rect(ctx, 0, 0, w, r1, P.grassLight);
  for (let r = r1; r < r2; r++) dither(ctx, 0, r, w, 1, P.grassLight, P.grass, (r - r1 + 0.5) / (r2 - r1));
  rect(ctx, 0, r2, w, r3 - r2, P.grass);
  for (let r = r3; r < r4; r++) dither(ctx, 0, r, w, 1, P.grass, P.grassDark, ((r - r3 + 0.5) / (r4 - r3)) * 0.35);
  dither(ctx, 0, r4, w, h - r4, P.grass, P.grassDark, 0.35);

  // Mảng nắng cho Bulbasaur
  for (const s of L.sunnySpots) {
    ellipse(ctx, s.x / G, row(s.y), 9, 3, P.grassLight);
  }

  // Ngọn cỏ: xa nhỏ và nhạt, gần to và đậm
  for (let i = 0; i < 900; i++) {
    const x = Math.floor(rand() * w);
    const r = Math.floor(rand() * h);
    const y = worldY(r);
    if (inPond(x * G, y, 8)) continue;
    if (y < 270) {
      rect(ctx, x, r, 1, 1, P.grass);
    } else if (y < 420) {
      rect(ctx, x, r, 1, 1, P.grassDark);
      rect(ctx, x + 1, r - 1, 1, 1, P.grassDark);
      rect(ctx, x + 2, r, 1, 1, P.grassDark);
    } else {
      rect(ctx, x, r - 1, 1, 2, P.grassDark);
      rect(ctx, x + 1, r - 2, 1, 3, P.treeDark);
      rect(ctx, x + 2, r - 1, 1, 2, P.grassDark);
      rect(ctx, x + 1, r - 2, 1, 1, P.grassLight);
    }
  }

  // Đường mòn: mép trên tối (đất lún xuống), mép dưới sáng
  for (let x = 0; x < w; x++) {
    const cy = row(L.pathY(x * G));
    const half = Math.round(L.pathHalf / G);
    const top = cy - half + (rand() < 0.2 ? 1 : 0);
    const bot = cy + half - (rand() < 0.2 ? 1 : 0);
    rect(ctx, x, top, 1, bot - top, P.path);
    rect(ctx, x, top, 1, 1, P.pathEdge);
    rect(ctx, x, bot, 1, 1, P.grassLight);
    if (rand() < 0.1) rect(ctx, x, top + 2 + Math.floor(rand() * Math.max(1, bot - top - 3)), 1, 1, P.pathEdge);
  }

  drawPond(ctx, row);
  for (const b of L.blocks) drawBlock(ctx, b, row);

  // Đá nhỏ, bóng về phải dưới
  for (let i = 0; i < 26; i++) {
    const x = Math.floor(rand() * w);
    const y = 250 + rand() * 240;
    const r = row(y);
    if (inPond(x * G, y, 20) || Math.abs(y - L.pathY(x * G)) < L.pathHalf + 6) continue;
    shade(ctx, () => rect(ctx, x + 1, r + 1, 2, 1, P.shadow));
    rect(ctx, x, r, 2, 1, P.pathEdge);
    rect(ctx, x, r, 1, 1, P.cloud);
  }

  // Hoa: ít, rải thành cụm để nền không rối
  const petals = [P.flowerPink, P.flowerYellow, P.flowerWhite];
  for (let cl = 0; cl < 34; cl++) {
    const cx = rand() * w;
    const cy = 240 + rand() * 270;
    const color = petals[cl % petals.length];
    const n = 2 + Math.floor(rand() * 3);
    for (let i = 0; i < n; i++) {
      const x = Math.round(cx + (rand() - 0.5) * 10);
      const y = cy + (rand() - 0.5) * 24;
      const r = row(y);
      if (inPond(x * G, y, 16) || Math.abs(y - L.pathY(x * G)) < L.pathHalf + 6) continue;
      if (L.blocks.some((b) => x * G > b.x0 - 8 && x * G < b.x1 + 8 && y > b.y0 - 8 && y < b.y1 + b.face + 8)) continue;
      if (y > 430) {
        rect(ctx, x, r - 1, 1, 1, color);
        rect(ctx, x - 1, r, 1, 1, color);
        rect(ctx, x + 1, r, 1, 1, color);
        rect(ctx, x, r, 1, 1, color === P.flowerYellow ? P.flowerWhite : P.flowerYellow);
        rect(ctx, x, r + 1, 1, 1, P.grassDark);
      } else {
        rect(ctx, x, r, 1, 1, color);
      }
    }
  }
  return c;
}

/** Ao thấp hơn mặt cỏ: mép đất phía xa lộ ra, mặt nước lùi xuống 2 hàng. */
function drawPond(ctx: Ctx, row: (y: number) => number) {
  const p = L.pond;
  const cx = p.x / G;
  const cy = row(p.y);
  const rx = p.rx / G;
  const ry = p.ry / G;
  const inside = (x: number, y: number, ox: number, oy: number, ax: number, ay: number) =>
    ((x - ox) / ax) ** 2 + ((y - oy) / ay) ** 2 < 1;
  for (let y = Math.floor(cy - ry - 2); y <= cy + ry + 2; y++) {
    for (let x = Math.floor(cx - rx - 2); x <= cx + rx + 2; x++) {
      if (inside(x, y, cx, cy, rx + 1, ry + 1) && !inside(x, y, cx, cy, rx, ry)) rect(ctx, x, y, 1, 1, P.dirtEdge);
      else if (inside(x, y, cx, cy, rx, ry)) {
        const water = inside(x, y, cx, cy + 2, rx, ry);
        rect(ctx, x, y, 1, 1, water ? P.water : P.dirtFront);
      }
    }
  }
  // Mép cỏ phía trước trùm lên mặt nước một chút
  for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
    const d = (x - cx) / rx;
    if (Math.abs(d) >= 1) continue;
    const y = Math.round(cy + ry * Math.sqrt(1 - d * d));
    rect(ctx, x, y, 1, 1, P.grassLight);
  }
  // Vệt sáng cố định trên mặt nước (vệt nhấp nháy là sprite riêng)
  rect(ctx, cx - rx * 0.5, cy - 1, 6, 1, P.waterLight);
  rect(ctx, cx - rx * 0.35, cy + 2, 3, 1, P.waterLight);
  rect(ctx, cx + rx * 0.3, cy + 4, 4, 1, P.waterLight);
}

/** Bậc đất có hai mặt: mặt trên màu cỏ, mặt trước màu đất. Bóng đổ về phải dưới. */
function drawBlock(ctx: Ctx, b: Block, row: (y: number) => number) {
  const x0 = Math.round(b.x0 / G);
  const x1 = Math.round(b.x1 / G);
  const t0 = row(b.y0);
  const t1 = row(b.y1);
  const f = Math.round(b.face / G);
  shade(ctx, () => {
    rect(ctx, x1, t0 + 2, 3, t1 - t0 + f - 1, P.shadow);
    rect(ctx, x0 + 2, t1 + f, x1 - x0 + 1, 2, P.shadow);
  });
  const rand = mulberry32(b.x0 * 7 + b.y0);
  const w = x1 - x0;
  // Mặt trên: cỏ sáng, góc bo tròn, vài ngọn cỏ
  rect(ctx, x0 + 1, t0, w - 2, 1, P.grassLight);
  rect(ctx, x0, t0 + 1, w, t1 - t0 - 1, P.grassLight);
  for (let i = 0; i < w / 4; i++) rect(ctx, x0 + 1 + Math.floor(rand() * (w - 2)), t0 + 1 + Math.floor(rand() * Math.max(1, t1 - t0 - 2)), 1, 1, P.grass);
  // Mặt trước: đất, cạnh trái được nắng, cạnh phải và đáy tối
  rect(ctx, x0, t1, w, f, P.dirtFront);
  rect(ctx, x0, t1, 1, f - 1, P.pathEdge);
  rect(ctx, x1 - 1, t1, 1, f, P.dirtEdge);
  rect(ctx, x0 + 1, t1 + f - 1, w - 1, 1, P.dirtEdge);
  for (let i = 0; i < w / 3; i++) {
    rect(ctx, x0 + 2 + Math.floor(rand() * (w - 4)), t1 + 2 + Math.floor(rand() * Math.max(1, f - 3)), 1, 1, P.dirtEdge);
  }
  // Mép cỏ rủ xuống mặt đất
  rect(ctx, x0, t1, w, 1, P.grassDark);
  for (let x = x0 + 1; x < x1 - 1; x++) if (rand() < 0.35) rect(ctx, x, t1 + 1, 1, 1, P.grassDark);
}

// ---------------------------------------------------------------------------
// Mặt đất màn Làm quen: cỏ cùng phong cách đồng cỏ và một ụ cỏ tròn ở giữa
// ---------------------------------------------------------------------------

/** Ụ cỏ: tâm mặt trên (lấy từ ENCOUNTER_SPOT), bán kính, chiều cao mặt trước (px). Pokémon đứng ở groundY = y. */
export const ENCOUNTER_MOUND = { x: ENCOUNTER_SPOT.x, y: ENCOUNTER_SPOT.y, rx: 168, ry: 40, face: 24 };

function drawEncounterGround(): HTMLCanvasElement {
  const w = VIEW.width / G;
  const h = Math.ceil((VIEW.height - GROUND_TOP) / G);
  const [c, ctx] = makeCanvas(w, h);
  const rand = mulberry32(L.seed + 9);
  const row = (worldY: number) => Math.round((worldY - GROUND_TOP) / G);
  const r1 = row(240);
  const r2 = row(290);
  rect(ctx, 0, 0, w, r1, P.grassLight);
  for (let r = r1; r < r2; r++) dither(ctx, 0, r, w, 1, P.grassLight, P.grass, (r - r1 + 0.5) / (r2 - r1));
  rect(ctx, 0, r2, w, h - r2, P.grass);
  const r3 = row(470);
  for (let r = r3; r < h; r++) dither(ctx, 0, r, w, 1, P.grass, P.grassDark, Math.min(0.4, ((r - r3 + 0.5) / (h - r3)) * 0.4));
  for (let i = 0; i < 260; i++) {
    const x = Math.floor(rand() * w);
    const r = Math.floor(rand() * h);
    const y = GROUND_TOP + r * G;
    if (y < 270) rect(ctx, x, r, 1, 1, P.grass);
    else {
      rect(ctx, x, r, 1, 1, P.grassDark);
      rect(ctx, x + 1, r - 1, 1, 1, P.grassDark);
      rect(ctx, x + 2, r, 1, 1, P.grassDark);
    }
  }
  const petals = [P.flowerPink, P.flowerYellow, P.flowerWhite];
  for (let i = 0; i < 40; i++) rect(ctx, Math.floor(rand() * w), Math.floor(rand() * h), 1, 1, petals[i % 3]);

  // Ụ cỏ: bóng đổ về phải dưới, mặt trước màu đất, mặt trên màu cỏ sáng
  const m = ENCOUNTER_MOUND;
  const cx = m.x / G;
  const cy = row(m.y);
  const rx = m.rx / G;
  const ry = m.ry / G;
  const f = m.face / G;
  shade(ctx, () => ellipse(ctx, cx + 3, cy + f + 2, rx, ry, P.shadow));
  for (let d = f; d > 0; d--) ellipse(ctx, cx, cy + d, rx, ry, d === f ? P.dirtEdge : P.dirtFront);
  ellipse(ctx, cx - 1, cy + f - 1, rx - 1, ry, P.dirtFront);
  ellipse(ctx, cx, cy, rx, ry, P.grassDark);
  ellipse(ctx, cx, cy - 1, rx, ry - 1, P.grassLight);
  ellipse(ctx, cx - 6, cy - 3, rx * 0.55, ry * 0.4, P.grassLight);
  for (let i = 0; i < 30; i++) {
    const a = rand() * Math.PI * 2;
    const k = Math.sqrt(rand()) * 0.9;
    rect(ctx, Math.round(cx + Math.cos(a) * rx * k), Math.round(cy - 1 + Math.sin(a) * (ry - 1) * k), 1, 1, P.grass);
  }
  for (let i = 0; i < Math.round(rx * 2); i += 3) {
    const x = Math.round(cx - rx + i + rand() * 2);
    const dd = (x - cx) / rx;
    if (Math.abs(dd) >= 1) continue;
    rect(ctx, x, Math.round(cy + ry * Math.sqrt(1 - dd * dd)) + 1, 1, 1, P.grassDark);
  }
  return c;
}

// ---------------------------------------------------------------------------
// Cỏ sát màn hình (tốc độ 1,2): chỉ trang trí, cao tối đa 40 px
// ---------------------------------------------------------------------------

function drawFrontGrass(): HTMLCanvasElement {
  const w = cols(L.parallax.front);
  const h = FRONT_GRASS_H / G;
  const [c, ctx] = makeCanvas(w, h);
  const rand = mulberry32(L.seed + 5);
  for (let x = 0; x < w; x++) {
    const clump = Math.max(0, Math.sin(x / 9 + 1.3) + Math.sin(x / 23) * 0.8);
    const blade = Math.round(1 + clump * 3 + rand() * 2);
    const top = h - Math.min(h, blade);
    const back = (x & 1) === 0;
    rect(ctx, x, top, 1, h - top, back ? P.treeDark : P.grassDark);
    rect(ctx, x, top, 1, 1, back ? P.grassDark : P.tree);
  }
  return c;
}

// ---------------------------------------------------------------------------
// Vật đứng trên mặt đất: cây, bụi, vệt sáng trên ao
// ---------------------------------------------------------------------------

/** Một khối tròn của tán cây: sáng ở trên bên trái, tối ở dưới bên phải. */
function blob(ctx: Ctx, cx: number, cy: number, r: number, light: string, mid: string, dark: string) {
  ellipse(ctx, cx, cy, r, Math.round(r * 0.9), dark);
  ellipse(ctx, cx - 1, cy - 1, r - 1, Math.round((r - 1) * 0.9) - 1, mid);
  ellipse(ctx, Math.round(cx - r * 0.35), Math.round(cy - r * 0.4), Math.round(r * 0.45), Math.round(r * 0.3), light);
}

/** Cây 44×54, gốc thân ở hàng TREE_BASE. */
export const TREE_BASE = 52;
export const TREE_H = 54;

function drawTree(variant: number): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(44, TREE_H);
  rect(ctx, 19, 34, 6, TREE_BASE - 34, P.trunk);
  rect(ctx, 23, 34, 2, TREE_BASE - 34, P.dirtEdge);
  rect(ctx, 17, TREE_BASE - 2, 10, 2, P.trunk);
  rect(ctx, 23, TREE_BASE - 2, 4, 2, P.dirtEdge);
  const blobs = variant
    ? [{ x: 15, y: 22, r: 11 }, { x: 30, y: 25, r: 10 }, { x: 22, y: 13, r: 12 }]
    : [{ x: 29, y: 22, r: 11 }, { x: 14, y: 25, r: 10 }, { x: 21, y: 13, r: 12 }];
  for (const b of blobs) blob(ctx, b.x, b.y, b.r, P.treeLight, P.tree, P.treeDark);
  rect(ctx, 14, 7, 2, 1, P.grassLight);
  rect(ctx, 9, 19, 1, 1, P.grassLight);
  return c;
}

/** Bụi 32×20, gốc ở hàng BUSH_BASE. */
export const BUSH_BASE = 18;
export const BUSH_H = 20;

function drawBush(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, BUSH_H);
  blob(ctx, 22, 11, 8, P.treeLight, P.tree, P.treeDark);
  blob(ctx, 10, 12, 7, P.treeLight, P.tree, P.treeDark);
  blob(ctx, 16, 8, 7, P.treeLight, P.tree, P.treeDark);
  rect(ctx, 7, 14, 1, 1, P.flowerPink);
  rect(ctx, 24, 13, 1, 1, P.flowerPink);
  rect(ctx, 17, 15, 1, 1, P.flowerWhite);
  return c;
}

function drawGlint(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(4, 1);
  rect(ctx, 0, 0, 4, 1, P.waterLight);
  return c;
}

export function registerMeadowArt(textures: Phaser.Textures.TextureManager) {
  const add = (key: string, canvas: HTMLCanvasElement) => {
    if (!textures.exists(key)) textures.addCanvas(key, canvas);
  };
  add('meadow:sky', drawSky());
  add('meadow:clouds', drawClouds());
  add('meadow:mountains', drawMountains());
  add('meadow:hills', drawHills());
  add('meadow:ground', drawGround());
  add('meadow:front', drawFrontGrass());
  add('encounter:ground', drawEncounterGround());
  add('obj:tree0', drawTree(0));
  add('obj:tree1', drawTree(1));
  add('obj:bush', drawBush());
  add('fx:glint', drawGlint());
}
