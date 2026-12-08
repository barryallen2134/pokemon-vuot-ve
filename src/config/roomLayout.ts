// Bố cục phòng ở nhà nhìn từ trên chéo xuống (docs/UPGRADE.md Bước 6). Tọa độ canvas 960×540, y là groundY.

/**
 * Đồ đạc dạng khối. Chân đồ chiếm vùng x0..x1 × y0..y1 trên sàn, cao h px.
 * Mặt trên vẽ ở y0-h..y1-h, mặt trước ở y1-h..y1.
 */
export interface Furniture {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  h: number;
}

export const ROOM_LAYOUT = {
  /** Chân tường sau (sàn bắt đầu từ đây). */
  wallBottom: 172,
  /** Mảng tường bên trái: rộng sideW ở chân tường sau, chân tường chéo xuống tới y = sideFloorY ở mép trái. */
  sideW: 72,
  sideFloorY: 236,
  window: { x0: 556, x1: 716, y0: 36, y1: 128 },
  /** Vệt nắng trên sàn: hình bình hành, đáy lệch sang phải `slant` px theo hướng nắng. */
  sunbeam: { x0: 560, x1: 712, y0: 176, y1: 336, slant: 96 },
  rug: { x: 480, y: 384, rx: 168, ry: 58 },
  bed: { x0: 764, x1: 924, y0: 176, y1: 296, h: 36 } as Furniture,
  table: { x0: 112, x1: 232, y0: 336, y1: 368, h: 32 } as Furniture,
  shelf: { x0: 108, x1: 252, y0: 172, y1: 196, h: 112 } as Furniture,
  pot: { x0: 320, x1: 364, y0: 184, y1: 204, h: 28 } as Furniture,
  /** Vùng Pokémon đi lại. */
  bounds: { left: 96, right: 932, top: 212, bottom: 508 },
};

export const FURNITURE: readonly Furniture[] = [ROOM_LAYOUT.bed, ROOM_LAYOUT.table, ROOM_LAYOUT.shelf, ROOM_LAYOUT.pot];

/** Điểm (x, y) có nằm trong chân một món đồ không (cộng thêm lề). */
export function onFurniture(f: Furniture, x: number, y: number, pad = 0): boolean {
  return x > f.x0 - pad && x < f.x1 + pad && y > f.y0 - pad && y < f.y1 + pad * 0.6;
}

/** Điểm có nằm trên thảm không (elip, cộng thêm lề). */
export function onRug(x: number, y: number, pad = 0): boolean {
  const r = ROOM_LAYOUT.rug;
  return ((x - r.x) / (r.rx + pad)) ** 2 + ((y - r.y) / (r.ry + pad * 0.5)) ** 2 < 1;
}

/** Chỗ con được chọn đứng: giữa thảm. */
export function rugCenter() {
  const r = ROOM_LAYOUT.rug;
  return { x: r.x, y: r.y + 10 };
}
