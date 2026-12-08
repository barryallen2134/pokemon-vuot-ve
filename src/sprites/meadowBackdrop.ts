// Các lớp nền đồng cỏ dựng sẵn cho màn Tiêu đề và Credits: cuộn bằng cách dời từng lớp theo
// tốc độ riêng (camera đứng yên), không có Pokémon hay vật cản.
import type Phaser from 'phaser';
import { MEADOW_LAYOUT as L } from '../config/meadowLayout';
import { SHADOW_ALPHA } from '../config/palette';
import { VIEW, WORLD, depthScale } from '../config/view';
import { FRONT_GRASS_H, GROUND_TOP, TREE_BASE, TREE_H, WORLD_PIXEL } from './meadowArt';

/** Độ dời tối đa (px thế giới) để lớp mặt đất không hở mép. */
export const MAX_OFFSET = WORLD.width - VIEW.width;

export interface MeadowBackdrop {
  /** Dời cả cảnh như khi camera ở scrollX = offset. */
  setOffset(offset: number): void;
  /** Mây trôi. */
  update(delta: number): void;
}

export function addMeadowBackdrop(scene: Phaser.Scene): MeadowBackdrop {
  const G = WORLD_PIXEL;
  const pf = L.parallax;
  const items: { obj: Phaser.GameObjects.Components.Transform; x: number; s: number }[] = [];
  const layer = (key: string, y: number, s: number, depth: number) => {
    const img = scene.add.image(0, y, key).setOrigin(0).setScale(G).setDepth(depth);
    items.push({ obj: img, x: 0, s });
  };
  scene.add.image(0, 0, 'meadow:sky').setOrigin(0).setScale(G).setDepth(-140);
  const cloudTex = scene.textures.get('meadow:clouds').getSourceImage();
  const clouds = scene.add.tileSprite(0, 8, VIEW.width / G, cloudTex.height, 'meadow:clouds').setOrigin(0).setScale(G).setDepth(-135);
  layer('meadow:mountains', 0, pf.mountains, -130);
  layer('meadow:hills', 0, pf.hills, -120);
  layer('meadow:ground', GROUND_TOP, pf.ground, -100);
  layer('meadow:front', VIEW.height - FRONT_GRASS_H, pf.front, 10000);
  // Hàng cây phía xa (không có hàng cây sát màn hình để khỏi che chữ)
  for (const t of L.trees.filter((tr) => tr.y < 300)) {
    const s = depthScale(t.y);
    const shadow = scene.add.image(t.x + 4 * s, t.y + s, 'obj:shadow').setDisplaySize(26 * s, 6 * s).setAlpha(SHADOW_ALPHA).setDepth(-50);
    const tree = scene.add.image(t.x, t.y, `obj:tree${t.v}`).setOrigin(0.5, TREE_BASE / TREE_H).setScale(s).setDepth(t.y);
    items.push({ obj: shadow, x: shadow.x, s: 1 }, { obj: tree, x: t.x, s: 1 });
  }
  let cloudOffset = 0;
  let current = 0;
  return {
    setOffset(offset: number) {
      current = Math.max(0, Math.min(MAX_OFFSET, offset));
      for (const it of items) it.obj.setX(Math.round(it.x - current * it.s));
      clouds.tilePositionX = (cloudOffset + current * pf.clouds) / G;
    },
    update(delta: number) {
      cloudOffset += (L.cloudDriftPx * delta) / 1000;
      clouds.tilePositionX = (cloudOffset + current * pf.clouds) / G;
    },
  };
}
