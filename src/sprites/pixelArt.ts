// Hình pixel nhỏ vẽ bằng code: bóng, tim, dấu giận, nốt nhạc, ngôi sao.
// Dùng được cả trong Phaser (texture) lẫn trong HTML (data URL).
import type Phaser from 'phaser';
import { PALETTE as P } from '../config/palette';

/** Mã chữ trong hình -> màu trong bảng màu chung. */
const COLORS: Record<string, string> = {
  k: P.uiText,
  r: P.heart,
  d: P.uiSecondary,
  w: P.cloud,
  s: P.cloudShade,
  y: P.flowerYellow,
  o: P.uiSecondary,
  b: P.skyTop,
  g: P.cloudShade,
  c: P.water,
  l: P.grassLight,
};

type Icon = { rows: string[]; outline?: string };

export const ICONS = {
  ball: {
    rows: [
      '....kkkk....',
      '..kkrrrrkk..',
      '.krrrrrrrrk.',
      '.krwrrrrrdk.',
      'krrrkkkkrrdk',
      'kkkkkwwkkkkk',
      'kkkkkwwkkkkk',
      'kwwwkkkkwwsk',
      '.kwwwwwwwsk.',
      '.kwwwwwwssk.',
      '..kksssskk..',
      '....kkkk....',
    ],
  },
  heart: {
    rows: [
      '.rr...rr.',
      'rwrr.rrrr',
      'rwrrrrrrr',
      'rrrrrrrrr',
      '.rrrrrrd.',
      '..rrrdd..',
      '...rdd...',
      '....d....',
    ],
    outline: 'k',
  },
  heartEmpty: {
    rows: [
      '.gg...gg.',
      'gggg.gggg',
      'ggggggggg',
      'ggggggggg',
      '.ggggggg.',
      '..ggggg..',
      '...ggg...',
      '....g....',
    ],
    outline: 'k',
  },
  anger: {
    rows: [
      '...r.r...',
      '..rr.rr..',
      '.rr...rr.',
      'rr.....rr',
      '.........',
      'rr.....rr',
      '.rr...rr.',
      '..rr.rr..',
      '...r.r...',
    ],
    outline: 'w',
  },
  note: {
    rows: [
      '...bbbb',
      '...b..b',
      '...b..b',
      '...b...',
      '.bbb...',
      'bbbb...',
      'bbb....',
    ],
    outline: 'w',
  },
  star: {
    rows: [
      '...y...',
      '...y...',
      '..yyy..',
      'yyywyyy',
      '..yyy..',
      '...y...',
      '...y...',
    ],
    outline: 'k',
  },
  sweat: {
    rows: [
      '..c..',
      '.ccc.',
      'ccwcc',
      'cccc.',
      '.cc..',
    ],
    outline: 'k',
  },
} satisfies Record<string, Icon>;

export type IconName = keyof typeof ICONS;

function drawIcon(icon: Icon): HTMLCanvasElement {
  const pad = icon.outline ? 1 : 0;
  const h = icon.rows.length;
  const w = Math.max(...icon.rows.map((r) => r.length));
  const canvas = document.createElement('canvas');
  canvas.width = w + pad * 2;
  canvas.height = h + pad * 2;
  const ctx = canvas.getContext('2d')!;
  const filled = (x: number, y: number) => {
    const ch = icon.rows[y]?.[x];
    return ch !== undefined && ch !== '.';
  };
  if (icon.outline) {
    ctx.fillStyle = COLORS[icon.outline];
    for (let y = -1; y <= h; y++) {
      for (let x = -1; x <= w; x++) {
        if (filled(x, y)) continue;
        if (filled(x - 1, y) || filled(x + 1, y) || filled(x, y - 1) || filled(x, y + 1)) {
          ctx.fillRect(x + pad, y + pad, 1, 1);
        }
      }
    }
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const ch = icon.rows[y][x];
      if (!ch || ch === '.') continue;
      ctx.fillStyle = COLORS[ch] ?? P.heart;
      ctx.fillRect(x + pad, y + pad, 1, 1);
    }
  }
  return canvas;
}

const urlCache = new Map<IconName, string>();

/** Data URL của icon, dùng cho thẻ <img> trong giao diện HTML. */
export function iconUrl(name: IconName): string {
  let url = urlCache.get(name);
  if (!url) {
    url = drawIcon(ICONS[name]).toDataURL();
    urlCache.set(name, url);
  }
  return url;
}

export const iconKey = (name: IconName) => `icon:${name}`;

/** Tạo texture Phaser cho mọi icon. */
export function registerIcons(textures: Phaser.Textures.TextureManager) {
  for (const name of Object.keys(ICONS) as IconName[]) {
    const key = iconKey(name);
    if (!textures.exists(key)) textures.addCanvas(key, drawIcon(ICONS[name]));
  }
}
