// Bảng màu ban ngày (docs/UPGRADE.md mục 4). Code vẽ nền và giao diện chỉ lấy màu từ file này.
// CSS dùng các biến --p-* tạo từ bảng này lúc khởi động (src/ui/theme.ts).
// Không phủ màu lên sprite và chân dung Pokémon.

export const PALETTE = {
  // Trời
  skyTop: '#7FD3FF',
  skyHorizon: '#E3F7FF',
  cloud: '#FFFFFF',
  cloudShade: '#D5ECFA',
  // Xa
  mountain: '#B5DDF0',
  hill: '#A6E3B0',
  // Sườn khuất nắng của núi và đồi (đậm hơn một bậc)
  mountainShade: '#9CCBE3',
  hillShade: '#8ED39C',
  // Cỏ
  grassLight: '#B4EC82',
  grass: '#93DB6B',
  grassDark: '#6FC05A',
  // Đất
  dirtFront: '#D9A066',
  dirtEdge: '#B87B4B',
  // Đường mòn
  path: '#F7E0AE',
  pathEdge: '#E3BF82',
  // Nước
  water: '#6FD3F2',
  waterLight: '#C9F4FF',
  // Cây
  treeLight: '#8FE08A',
  tree: '#5CC46B',
  treeDark: '#3FA35A',
  trunk: '#A8704A',
  // Hoa
  flowerPink: '#FF8FB1',
  flowerYellow: '#FFD84D',
  flowerWhite: '#FFFFFF',
  // Nhà
  wall: '#FFF1D6',
  wallSide: '#F5DDB8',
  floorLight: '#F2C68F',
  floorDark: '#E5B277',
  rug: '#8EC9F5',
  rugPattern: '#F9F3FF',
  // Mọi loại bóng, vẽ với độ trong suốt SHADOW_ALPHA
  shadow: '#3D5A80',
  // Giao diện
  uiPanel: '#FFFBEF',
  uiBorder: '#5B4B8A',
  uiText: '#33295A',
  uiPrimary: '#FFC94D',
  uiSecondary: '#FF9B7A',
  heart: '#FF5C8A',
  /** Vệt sáng phía trên nút chính (UPGRADE, phần "Nút bấm kiểu khối"). */
  uiPrimaryLight: '#FFE7A6',
  /** Chữ độ khó Dễ, Vừa, Khó; chỉ dùng trên nền sáng, không đặt lên nút vàng (docs/MAU-DO-KHO.md). */
  diffEasy: '#257A36',
  diffMedium: '#9A5500',
  diffHard: '#B8283F',
} as const;

export type PaletteName = keyof typeof PALETTE;

/** Độ trong suốt của mọi bóng đổ. */
export const SHADOW_ALPHA = 0.28;

/** Màu dạng số cho Phaser (0xRRGGBB). */
export function hex(name: PaletteName): number {
  return parseInt(PALETTE[name].slice(1), 16);
}

/** Tên biến CSS của một màu: uiText -> --p-ui-text. */
export function cssVarName(name: PaletteName): string {
  return `--p-${name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`;
}
