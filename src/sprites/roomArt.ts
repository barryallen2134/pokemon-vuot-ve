// Phòng ở nhà 2.5D (docs/UPGRADE.md Bước 6): nhìn từ trên chéo xuống, vẽ theo lưới 4 px.
// Nền (tường, sàn, cửa sổ, nắng, thảm, bóng đồ đạc) là một texture; mỗi món đồ là một texture riêng
// để che Pokémon đứng phía sau đúng thứ tự (setDepth theo mép trước của món đồ).
import type Phaser from 'phaser';
import { PALETTE as P, SHADOW_ALPHA } from '../config/palette';
import { ROOM_LAYOUT as R, FURNITURE, type Furniture } from '../config/roomLayout';
import { VIEW } from '../config/view';
import { ellipse, makeCanvas, mulberry32, rect, type Ctx } from './backdrops';

/** Mỗi điểm ảnh của phòng rộng 4 px trên canvas. */
export const ROOM_PIXEL = 4;
const G = ROOM_PIXEL;

/** Vẽ theo tọa độ px của canvas 960×540, tự đổi sang lưới. */
function px(ctx: Ctx, x: number, y: number, w: number, h: number, color: string) {
  rect(ctx, Math.round(x / G), Math.round(y / G), Math.max(1, Math.round(w / G)), Math.max(1, Math.round(h / G)), color);
}

function shadowed(ctx: Ctx, draw: () => void) {
  ctx.globalAlpha = SHADOW_ALPHA;
  draw();
  ctx.globalAlpha = 1;
}

// ---------------------------------------------------------------------------
// Nền phòng
// ---------------------------------------------------------------------------

function drawRoomBg(): HTMLCanvasElement {
  const w = VIEW.width / G;
  const h = VIEW.height / G;
  const [c, ctx] = makeCanvas(w, h);
  const wb = R.wallBottom / G;
  const side = R.sideW / G;
  const sideFloor = R.sideFloorY / G;

  // Tường sau, hoa văn chấm nhỏ
  rect(ctx, 0, 0, w, wb, P.wall);
  for (let y = 3; y < wb - 4; y += 6) {
    for (let x = side + 3 + ((y / 6) % 2) * 3; x < w; x += 6) rect(ctx, x, y, 1, 1, P.wallSide);
  }
  // Chân tường
  rect(ctx, side, wb - 2, w - side, 1, P.wallSide);
  rect(ctx, side, wb - 1, w - side, 1, P.floorDark);

  // Sàn gỗ: các hàng ván cao dần về phía gần, đường nối so le
  rect(ctx, 0, wb, w, h - wb, P.floorLight);
  const rand = mulberry32(42);
  let y = wb;
  let rowH = 5;
  let rowIndex = 0;
  while (y < h) {
    rect(ctx, 0, y + rowH - 1, w, 1, P.floorDark);
    let x = (rowIndex % 2) * 9 + Math.floor(rand() * 6);
    while (x < w) {
      rect(ctx, x, y, 1, rowH - 1, P.floorDark);
      if (rand() < 0.3) rect(ctx, x + 4 + Math.floor(rand() * 8), y + 1 + Math.floor(rand() * Math.max(1, rowH - 3)), 2, 1, P.floorDark);
      x += 18 + Math.floor(rand() * 8);
    }
    y += rowH;
    rowIndex++;
    if (rowIndex % 3 === 0) rowH++;
  }

  // Mảng tường bên trái (che phần sàn bên dưới đường chéo)
  for (let yy = 0; yy < sideFloor; yy++) {
    const edge = yy < wb ? side : Math.round(side * (1 - (yy - wb) / (sideFloor - wb)));
    if (edge <= 0) continue;
    rect(ctx, 0, yy, edge, 1, P.wallSide);
    rect(ctx, edge - 1, yy, 1, 1, P.floorDark);
  }
  rect(ctx, side - 1, 0, 1, wb, P.floorDark);

  drawWindow(ctx);

  // Vệt nắng từ cửa sổ rơi chéo xuống sàn
  const s = R.sunbeam;
  ctx.globalAlpha = 0.5;
  for (let yy = s.y0 / G; yy < s.y1 / G; yy++) {
    const t = (yy - s.y0 / G) / ((s.y1 - s.y0) / G);
    const off = (s.slant / G) * t;
    rect(ctx, s.x0 / G + off, yy, (s.x1 - s.x0) / G, 1, P.wall);
  }
  ctx.globalAlpha = 1;

  drawRug(ctx);

  // Bóng đồ đạc đổ về phải dưới, nằm dưới mọi thứ
  for (const f of FURNITURE) {
    shadowed(ctx, () => {
      px(ctx, f.x1, f.y0 + 4, Math.min(28, f.h * 0.5), f.y1 - f.y0, P.shadow);
      px(ctx, f.x0 + 12, f.y1, f.x1 - f.x0 + Math.min(28, f.h * 0.5) - 12, 8, P.shadow);
    });
  }
  return c;
}

function drawWindow(ctx: Ctx) {
  const wd = R.window;
  const x0 = wd.x0 / G;
  const x1 = wd.x1 / G;
  const y0 = wd.y0 / G;
  const y1 = wd.y1 / G;
  // Rèm hai bên
  rect(ctx, x0 - 5, y0 - 2, 4, y1 - y0 + 6, P.flowerPink);
  rect(ctx, x1 + 1, y0 - 2, 4, y1 - y0 + 6, P.flowerPink);
  rect(ctx, x0 - 5, y0 - 2, 1, y1 - y0 + 6, P.rugPattern);
  rect(ctx, x0 - 7, y0 - 3, x1 - x0 + 14, 1, P.trunk);
  // Khung và kính
  rect(ctx, x0 - 1, y0 - 1, x1 - x0 + 2, y1 - y0 + 2, P.trunk);
  rect(ctx, x0, y0, x1 - x0, y1 - y0, P.skyTop);
  rect(ctx, x0, y0 + Math.round((y1 - y0) * 0.6), x1 - x0, Math.round((y1 - y0) * 0.4), P.skyHorizon);
  ellipse(ctx, x0 + 10, y0 + 7, 5, 2, P.cloud);
  ellipse(ctx, x0 + 14, y0 + 6, 4, 2, P.cloud);
  rect(ctx, x0, y1 - 4, x1 - x0, 4, P.hill);
  rect(ctx, x0 + Math.round((x1 - x0) / 2), y0, 1, y1 - y0, P.trunk);
  rect(ctx, x0, y0 + Math.round((y1 - y0) / 2), x1 - x0, 1, P.trunk);
  // Bậu cửa: mặt trên sáng, mặt trước tối
  rect(ctx, x0 - 3, y1 + 1, x1 - x0 + 6, 1, P.wall);
  rect(ctx, x0 - 3, y1 + 2, x1 - x0 + 6, 2, P.floorDark);
}

function drawRug(ctx: Ctx) {
  const r = R.rug;
  const cx = r.x / G;
  const cy = r.y / G;
  const rx = r.rx / G;
  const ry = r.ry / G;
  // Thảm dày một hàng: mặt trước tối hơn
  shadowed(ctx, () => ellipse(ctx, cx + 1, cy + 2, rx, ry, P.shadow));
  ellipse(ctx, cx, cy + 1, rx, ry, P.uiBorder);
  ellipse(ctx, cx, cy, rx, ry, P.rug);
  ellipse(ctx, cx, cy, rx - 2, ry - 1, P.rugPattern);
  ellipse(ctx, cx, cy, rx - 3, ry - 2, P.rug);
  // Họa tiết hình thoi
  for (let i = -3; i <= 3; i++) {
    const x = Math.round(cx + i * (rx / 4.2));
    const half = 3 - Math.abs(i) * 0.3;
    for (let d = -2; d <= 2; d++) rect(ctx, x - Math.round(half - Math.abs(d) * 1.2), cy + d, Math.max(1, Math.round((half - Math.abs(d) * 1.2) * 2)), 1, P.rugPattern);
  }
}

// ---------------------------------------------------------------------------
// Đồ đạc: mỗi món một texture, đặt tại (x0 - padX, y0 - h - extraTop)
// ---------------------------------------------------------------------------

export interface FurnitureArt {
  key: string;
  /** Góc trên trái của texture trên canvas 960×540. */
  x: number;
  y: number;
  /** Thứ tự vẽ: mép trước của món đồ. */
  depth: number;
}

/** Khung vẽ cho một món đồ, cộng thêm phần nhô lên trên (đầu giường, lá cây). */
function furnitureCanvas(f: Furniture, extraTop: number, padX = 0) {
  const ox = f.x0 - padX;
  const oy = f.y0 - f.h - extraTop;
  const [c, ctx] = makeCanvas((f.x1 - f.x0 + padX * 2) / G, (f.y1 - oy) / G);
  /** Vẽ theo tọa độ canvas 960×540. */
  const at = (x: number, y: number, w: number, h: number, color: string) => px(ctx, x - ox, y - oy, w, h, color);
  return { c, at, art: { x: ox, y: oy, depth: f.y1 } };
}

/** Mặt trên và mặt trước của một khối, cạnh trái sáng, cạnh phải tối. */
function block(at: (x: number, y: number, w: number, h: number, c: string) => void, f: Furniture, top: string, front: string, edge: string) {
  const w = f.x1 - f.x0;
  at(f.x0, f.y0 - f.h, w, f.y1 - f.y0, top);
  at(f.x0, f.y1 - f.h, w, f.h, front);
  at(f.x0, f.y0 - f.h, w, G, P.wall);
  at(f.x0, f.y1 - f.h, w, G, edge);
  at(f.x1 - G, f.y1 - f.h, G, f.h, edge);
  at(f.x0, f.y1 - G, w, G, edge);
}

function drawBed() {
  const f = R.bed;
  const { c, at, art } = furnitureCanvas(f, 44);
  const w = f.x1 - f.x0;
  // Đầu giường nhô lên sát tường
  at(f.x0, f.y0 - f.h - 44, w, 48, P.trunk);
  at(f.x0, f.y0 - f.h - 44, w, G, P.floorLight);
  at(f.x0 + 8, f.y0 - f.h - 36, w - 16, 28, P.floorDark);
  block(at, f, P.rugPattern, P.trunk, P.dirtEdge);
  // Chăn và gối
  at(f.x0 + 8, f.y0 - f.h + 36, w - 16, f.y1 - f.y0 - 40, P.rug);
  at(f.x0 + 8, f.y0 - f.h + 36, w - 16, G, P.rugPattern);
  at(f.x0 + 8, f.y1 - f.h - 8, w - 16, G, P.uiBorder);
  at(f.x0 + 20, f.y0 - f.h + 8, w - 40, 20, P.cloud);
  at(f.x0 + 20, f.y0 - f.h + 24, w - 40, G, P.cloudShade);
  // Chăn rủ xuống mặt trước
  at(f.x0 + 8, f.y1 - f.h, w - 16, 16, P.rug);
  at(f.x0 + 8, f.y1 - f.h + 12, w - 16, G, P.uiBorder);
  return { c, art };
}

function drawTable() {
  const f = R.table;
  const { c, at, art } = furnitureCanvas(f, 20);
  block(at, f, P.dirtFront, P.trunk, P.dirtEdge);
  // Chiếc cốc và quyển sách trên bàn
  at(f.x0 + 20, f.y0 - f.h - 4, 16, 16, P.cloud);
  at(f.x0 + 32, f.y0 - f.h, 4, 8, P.cloudShade);
  at(f.x0 + 20, f.y0 - f.h - 4, 16, G, P.rugPattern);
  at(f.x0 + 60, f.y0 - f.h + 4, 36, 8, P.uiSecondary);
  at(f.x0 + 60, f.y0 - f.h + 12, 36, G, P.dirtEdge);
  return { c, art };
}

function drawShelf() {
  const f = R.shelf;
  const { c, at, art } = furnitureCanvas(f, 0);
  block(at, f, P.floorLight, P.trunk, P.dirtEdge);
  // Ngăn kệ và sách nhiều màu
  const top = f.y1 - f.h + 12;
  const inner = { x0: f.x0 + 8, x1: f.x1 - 8 };
  const rows = 3;
  const rowH = (f.h - 24) / rows;
  const colors = [P.flowerPink, P.uiPrimary, P.rug, P.tree, P.uiSecondary, P.cloud];
  const rand = mulberry32(7);
  for (let r = 0; r < rows; r++) {
    const y = top + r * rowH;
    at(inner.x0, y, inner.x1 - inner.x0, rowH - 4, P.dirtEdge);
    let x = inner.x0 + 4;
    while (x < inner.x1 - 12) {
      const bw = 8 + Math.floor(rand() * 2) * 4;
      const bh = rowH - 12 - Math.floor(rand() * 2) * 4;
      at(x, y + rowH - 4 - bh, bw, bh, colors[Math.floor(rand() * colors.length)]);
      x += bw + (rand() < 0.2 ? 12 : 0);
    }
    at(inner.x0, y + rowH - 4, inner.x1 - inner.x0, 4, P.floorLight);
  }
  return { c, art };
}

function drawPot() {
  const f = R.pot;
  const { c, at, art } = furnitureCanvas(f, 64, 20);
  block(at, f, P.dirtEdge, P.dirtFront, P.dirtEdge);
  at(f.x0 + 4, f.y1 - f.h + 8, f.x1 - f.x0 - 8, G, P.uiSecondary);
  // Lá cây: ba khối tròn, sáng ở trên bên trái
  const cx = ((f.x0 + f.x1) / 2 - art.x) / G;
  const base = (f.y0 - f.h - art.y) / G;
  const ctx = c.getContext('2d')!;
  for (const b of [{ dx: -5, dy: -6, r: 6 }, { dx: 5, dy: -7, r: 6 }, { dx: 0, dy: -12, r: 6 }]) {
    ellipse(ctx, cx + b.dx, base + b.dy, b.r, b.r - 1, P.treeDark);
    ellipse(ctx, cx + b.dx - 1, base + b.dy - 1, b.r - 1, b.r - 2, P.tree);
    ellipse(ctx, cx + b.dx - 2, base + b.dy - 2, 2, 1, P.treeLight);
  }
  rect(ctx, cx, base - 3, 1, 3, P.treeDark);
  return { c, art };
}

/** Vị trí từng món đồ (sau khi registerRoomArt chạy). */
export const ROOM_FURNITURE: FurnitureArt[] = [];

export function registerRoomArt(textures: Phaser.Textures.TextureManager) {
  if (!textures.exists('room:bg')) textures.addCanvas('room:bg', drawRoomBg());
  ROOM_FURNITURE.length = 0;
  const items = { bed: drawBed(), table: drawTable(), shelf: drawShelf(), pot: drawPot() };
  for (const [name, { c, art }] of Object.entries(items)) {
    const key = `room:${name}`;
    if (!textures.exists(key)) textures.addCanvas(key, c);
    ROOM_FURNITURE.push({ key, ...art });
  }
}
