// Bố cục đồng cỏ rộng WORLD.width (docs/UPGRADE.md mục 3–5). Mọi y là groundY (chân chạm đất).
import type { PokemonId } from './pokemon';
import { WORLD } from './view';

export interface Point {
  x: number;
  y: number;
}

/** Vùng chữ nhật trên mặt đất (bậc đất). y0..y1 là mặt trên, mặt trước cao `face` px phía dưới y1. */
export interface Block {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  face: number;
}

export const MEADOW_LAYOUT = {
  seed: 20261208,

  /** Tốc độ cuộn của từng lớp so với camera (docs/UPGRADE.md mục 4). */
  parallax: { sky: 0, clouds: 0.1, mountains: 0.25, hills: 0.5, ground: 1, front: 1.2 },
  /** Mây tự trôi sang trái, px mỗi giây. */
  cloudDriftPx: 6,

  /** Đường mòn uốn lượn chạy ngang cả đồng cỏ. */
  pathY: (x: number) => 372 + 46 * Math.sin(x / 290 + 0.4),
  pathHalf: 22,

  /** Ao: Pokémon không đi vào (trừ Mew bay qua). */
  pond: { x: 1420, y: 330, rx: 140, ry: 46 },

  /** Gốc cây (groundY tại chân thân cây). */
  trees: [
    { x: 60, y: 240, v: 0 }, { x: 420, y: 232, v: 1 }, { x: 900, y: 226, v: 0 }, { x: 1150, y: 244, v: 1 },
    { x: 660, y: 380, v: 1 },
    // Hàng cây sát màn hình: đặt ở hai mép và giữa, tránh chỗ quen của các con
    { x: -10, y: 524, v: 0 }, { x: 1000, y: 522, v: 1 }, { x: 1930, y: 526, v: 0 },
  ],
  /** Cây Mimikyu đứng dưới tán. */
  mimikyuTree: 4,

  /** Bụi cỏ. Eevee chỉ nấp sau ba bụi đầu. */
  bushes: [
    { x: 240, y: 290 }, { x: 130, y: 430 }, { x: 560, y: 300 },
    { x: 1000, y: 270 }, { x: 1460, y: 470 }, { x: 1750, y: 300 },
  ],
  eeveeBushes: [0, 1, 2],

  /** Bậc đất: Pokémon không đi qua. */
  blocks: [
    { x0: 1640, x1: 1910, y0: 236, y1: 262, face: 20 },
    { x0: 940, x1: 1090, y0: 236, y1: 254, face: 16 },
    { x0: 720, x1: 880, y0: 440, y1: 466, face: 20 },
  ] as Block[],

  /** Chỗ nắng cho Bulbasaur. */
  sunnySpots: [
    { x: 380, y: 400 }, { x: 300, y: 470 }, { x: 480, y: 470 }, { x: 440, y: 340 },
  ] as Point[],

  /** 5 điểm lấp lánh cho Meowth. */
  sparkles: [
    { x: 1500, y: 430 }, { x: 1600, y: 486 }, { x: 1700, y: 380 }, { x: 1820, y: 470 }, { x: 1760, y: 340 },
  ] as Point[],

  /** Charmander đi tuần giữa hai điểm. */
  patrol: { a: { x: 480, y: 262 }, b: { x: 780, y: 262 } },

  /** Mew bay hình số 8 quanh tâm này. */
  mewLoop: { x: 1560, y: 300, ax: 130, ay: 54 },

  /** Chỗ xuất hiện lúc vào màn: rải đều trên chiều rộng, cách nhau ít nhất 120 px. */
  spawn: {
    jigglypuff: { x: 150, y: 330 },
    eevee: { x: 240, y: 280 },
    bulbasaur: { x: 380, y: 400 },
    charmander: { x: 520, y: 262 },
    mimikyu: { x: 700, y: 394 },
    snorlax: { x: 820, y: 0 }, // y tính theo đường mòn
    piplup: { x: 960, y: 300 },
    psyduck: { x: 1160, y: 456 },
    pikachu: { x: 1200, y: 420 },
    squirtle: { x: 1330, y: 400 },
    mew: { x: 1560, y: 300 },
    meowth: { x: 1680, y: 450 },
    gengar: { x: 1800, y: 300 },
    togepi: { x: 1870, y: 420 },
  } as Record<PokemonId, Point>,

  bounds: { left: 24, right: WORLD.width - 24, top: WORLD.minGroundY, bottom: WORLD.maxGroundY },
};

/** Các điểm quanh bờ ao cho Squirtle (đi vòng). */
export function pondRing(count = 8, margin = { x: 50, y: 28 }): Point[] {
  const p = MEADOW_LAYOUT.pond;
  return Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2;
    return { x: Math.round(p.x + Math.cos(a) * (p.rx + margin.x)), y: Math.round(p.y + Math.sin(a) * (p.ry + margin.y)) };
  });
}

/** Điểm (x, y) có nằm trong ao không (cộng thêm lề). */
export function inPond(x: number, y: number, pad = 0): boolean {
  const p = MEADOW_LAYOUT.pond;
  return ((x - p.x) / (p.rx + pad)) ** 2 + ((y - p.y) / (p.ry + pad * 0.5)) ** 2 < 1;
}

/** Điểm có nằm trên bậc đất không. */
export function onBlock(x: number, y: number, pad = 0): boolean {
  return MEADOW_LAYOUT.blocks.some((b) => x > b.x0 - pad && x < b.x1 + pad && y > b.y0 - pad && y < b.y1 + b.face * 0.5 + pad);
}
