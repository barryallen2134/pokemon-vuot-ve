// Hiệu ứng pixel: tim khi thích, dấu giận khi ghét, nốt nhạc khi bình thường, sao khi bắt được.
import Phaser from 'phaser';
import type { Reaction } from '../logic/rules';
import { iconKey, type IconName } from './pixelArt';

function floatIcon(
  scene: Phaser.Scene,
  icon: IconName,
  x: number,
  y: number,
  { scale = 1, rise = 18, delay = 0, drift = 0, duration = 900 } = {},
) {
  const img = scene.add.image(Math.round(x), Math.round(y), iconKey(icon)).setScale(scale).setDepth(10_000).setAlpha(0);
  scene.tweens.add({
    targets: img,
    delay,
    y: y - rise * scale,
    x: x + drift * scale,
    alpha: { from: 1, to: 0 },
    duration,
    ease: 'Sine.easeOut',
    onComplete: () => img.destroy(),
  });
}

/** Hiệu ứng theo phản ứng, đặt trên đầu Pokémon. */
export function reactionEffect(scene: Phaser.Scene, reaction: Reaction, x: number, headY: number, scale = 1) {
  if (reaction === 'like') {
    floatIcon(scene, 'heart', x - 8 * scale, headY, { scale, delay: 0, drift: -4 });
    floatIcon(scene, 'heart', x + 6 * scale, headY - 4 * scale, { scale, delay: 180, drift: 4 });
    floatIcon(scene, 'heart', x, headY - 2 * scale, { scale, delay: 360 });
  } else if (reaction === 'hate') {
    const img = scene.add.image(x + 10 * scale, headY, iconKey('anger')).setScale(0).setDepth(10_000);
    scene.tweens.add({
      targets: img,
      scale: { from: scale * 0.5, to: scale * 1.2 },
      yoyo: true,
      repeat: 2,
      duration: 160,
      onComplete: () => {
        scene.tweens.add({ targets: img, alpha: 0, duration: 250, onComplete: () => img.destroy() });
      },
    });
    floatIcon(scene, 'sweat', x - 10 * scale, headY + 2 * scale, { scale, rise: 6, duration: 700 });
  } else {
    floatIcon(scene, 'note', x + 6 * scale, headY, { scale, drift: 6 });
    floatIcon(scene, 'note', x - 6 * scale, headY - 2 * scale, { scale, delay: 250, drift: -6 });
  }
}

/** Sao bung ra quanh một điểm (ăn mừng). */
export function starBurst(scene: Phaser.Scene, x: number, y: number, scale = 1, count = 8) {
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const img = scene.add.image(x, y, iconKey('star')).setScale(scale).setDepth(10_001);
    scene.tweens.add({
      targets: img,
      x: x + Math.cos(a) * 34 * scale,
      y: y + Math.sin(a) * 22 * scale,
      alpha: { from: 1, to: 0 },
      angle: 180,
      duration: 800,
      ease: 'Cubic.easeOut',
      onComplete: () => img.destroy(),
    });
  }
}
