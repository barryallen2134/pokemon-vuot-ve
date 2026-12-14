// Hiệu ứng tiến hóa (docs/TIEN-HOA.md mục 5): nền tối, vòng năng lượng, hạt sáng quay quanh,
// Pokémon xoay theo vòng tròn và phát sáng, chớp trắng, đổi sprite, dạng mới hiện ra.
// Chỉ dùng tween, timeline và particle của Phaser; mọi thứ tạo ra đều nằm trong scene nên tự dọn khi scene tắt.
import Phaser from 'phaser';
import type { SpriteId } from '../config/evolution';
import { VIEW } from '../config/view';
import { hex } from '../config/palette';
import type { Actor } from './actor';
import { DIR } from './pmd';
import { iconKey } from './pixelArt';

const SPARK = 'evo:spark';
/** Thứ tự vẽ: lớp tối trên cả phòng, Pokémon và hiệu ứng trên lớp tối. */
const DEPTH = { dim: 20_000, back: 20_001, actor: 20_002, front: 20_003, flash: 20_010 };

/** Mốc thời gian (ms), theo storyboard: chuẩn bị, vòng năng lượng, bùng sáng, dạng mới. */
const T = { prepEnd: 400, ringEnd: 1800, flashAt: 2050, swapAt: 2150, showEnd: 3300 };

export interface EvolutionFxOpts {
  reduced: boolean;
  /** Lúc chớp sáng: đổi sprite ngay tại đây. */
  onSwap: () => void;
  /** Hiệu ứng xong hẳn. */
  onDone: () => void;
}

/** Hạt sáng 3×3 điểm hình dấu cộng, vẽ một lần. */
function ensureSpark(scene: Phaser.Scene) {
  if (scene.textures.exists(SPARK)) return;
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  g.fillStyle(0xffffff, 1);
  g.fillRect(1, 0, 1, 3);
  g.fillRect(0, 1, 3, 1);
  g.generateTexture(SPARK, 3, 3);
  g.destroy();
}

export function playEvolution(scene: Phaser.Scene, a: Actor, _target: SpriteId, opts: EvolutionFxOpts) {
  ensureSpark(scene);
  const cx = a.x;
  const cy = a.centerY();
  const R = 30 * a.scale; // bán kính vòng năng lượng quanh thân
  const made: Phaser.GameObjects.GameObject[] = [];
  const keep = <G extends Phaser.GameObjects.GameObject>(g: G) => (made.push(g), g);

  // A. Nền tối, Pokémon nổi lên trên
  const dim = keep(scene.add.rectangle(0, 0, VIEW.width, VIEW.height, hex('uiText'), 1).setOrigin(0).setAlpha(0).setDepth(DEPTH.dim));
  dim.setScrollFactor(0);
  a.sprite.setDepth(DEPTH.actor);
  a.shadow.setDepth(DEPTH.actor - 0.5);
  scene.tweens.add({ targets: dim, alpha: 0.55, duration: T.prepEnd, ease: 'Sine.easeOut' });

  // Phát sáng quanh sprite (WebGL). Trình duyệt chỉ có Canvas thì bỏ qua, vẫn còn vòng và hạt sáng.
  const glow = a.sprite.preFX?.addGlow(hex('cloud'), 0, 0, false, 0.1, 12);

  // B. Vòng năng lượng và 3 vòng hạt sáng quay khác tốc độ, khác chiều
  const ring = keep(scene.add.circle(cx, cy, R, 0xffffff, 0).setStrokeStyle(3, hex('uiPrimaryLight'), 1).setDepth(DEPTH.back));
  ring.setScale(0.2).setAlpha(0);
  const orbits = [
    { n: 10, r: R, speed: 1, dir: 1, color: hex('cloud') },
    { n: 8, r: R * 0.75, speed: 1.6, dir: -1, color: hex('uiPrimary') },
    { n: 6, r: R * 1.25, speed: 0.7, dir: 1, color: hex('uiPrimaryLight') },
  ];
  const sparks = orbits.flatMap((o, oi) =>
    Array.from({ length: o.n }, (_, i) => {
      const img = keep(scene.add.image(cx, cy, SPARK).setScale(a.scale).setTint(o.color).setAlpha(0));
      img.setDepth(i % 2 ? DEPTH.front : DEPTH.back);
      return { img, o, phase: (i / o.n) * Math.PI * 2 + oi };
    }),
  );
  const placeSparks = (turn: number, radiusK: number) => {
    for (const s of sparks) {
      const ang = s.phase + turn * s.o.speed * s.o.dir;
      const x = cx + Math.cos(ang) * s.o.r * radiusK;
      const y = cy + Math.sin(ang) * s.o.r * radiusK * 0.55; // elip, nhìn nghiêng như mặt sàn
      s.img.setPosition(Math.round(x), Math.round(y));
      // Hạt ở nửa trước (dưới) vẽ đè lên Pokémon, nửa sau vẽ phía sau
      s.img.setDepth(Math.sin(ang) > 0 ? DEPTH.front : DEPTH.back);
    }
  };
  placeSparks(0, 0.2);

  const timeline = scene.add.timeline([
    {
      at: T.prepEnd,
      run: () => {
        scene.tweens.add({ targets: ring, scale: 1, alpha: 1, duration: 500, ease: 'Back.easeOut' });
        scene.tweens.add({ targets: sparks.map((s) => s.img), alpha: 1, duration: 400 });
        if (glow) scene.tweens.add({ targets: glow, outerStrength: 4, duration: T.ringEnd - T.prepEnd, ease: 'Sine.easeIn' });
        // Hạt quay nhanh dần, vòng co lại sát thân trước khi bùng sáng
        if (!opts.reduced) {
          scene.tweens.addCounter({
            from: 0,
            to: Math.PI * 7,
            duration: T.flashAt - T.prepEnd,
            ease: 'Quad.easeIn',
            onUpdate: (tw) => {
              const p = tw.progress;
              placeSparks(tw.getValue() ?? 0, 1 - 0.35 * p * p);
            },
          });
          // Pokémon xoay theo vòng tròn: đổi hướng nhìn qua 8 hướng, nhanh dần (không làm méo sprite)
          scene.tweens.addCounter({
            from: 0,
            to: 8 * 4,
            duration: T.flashAt - T.prepEnd,
            ease: 'Quad.easeIn',
            onUpdate: (tw) => a.play('Idle', Math.floor(tw.getValue() ?? 0) % 8),
          });
          scene.tweens.add({ targets: ring, angle: 360, duration: T.flashAt - T.prepEnd, ease: 'Quad.easeIn' });
        } else {
          placeSparks(0, 1);
        }
      },
    },
    {
      at: T.ringEnd,
      run: () => {
        // C. Bùng sáng nhanh
        if (glow) scene.tweens.add({ targets: glow, outerStrength: 12, duration: T.flashAt - T.ringEnd, ease: 'Quad.easeIn' });
        scene.tweens.add({ targets: ring, scale: 1.4, alpha: 0.4, duration: T.flashAt - T.ringEnd });
      },
    },
    {
      at: T.flashAt,
      run: () => {
        const flash = keep(scene.add.rectangle(0, 0, VIEW.width, VIEW.height, 0xffffff, 1).setOrigin(0).setDepth(DEPTH.flash));
        flash.setScrollFactor(0).setAlpha(0);
        // Chớp ngắn; giảm chuyển động thì chớp nhẹ hơn
        scene.tweens.chain({
          targets: flash,
          tweens: [
            { alpha: opts.reduced ? 0.4 : 0.85, duration: 100, ease: 'Quad.easeOut' },
            { alpha: 0, duration: 380, ease: 'Quad.easeIn', delay: 80 },
          ],
        });
      },
    },
    {
      at: T.swapAt,
      run: () => {
        // Đổi sprite lúc màn trắng nhất, giữ nguyên vị trí và điểm neo
        a.sprite.setAlpha(0);
        opts.onSwap();
        a.sprite.setDepth(DEPTH.actor);
        a.shadow.setDepth(DEPTH.actor - 0.5);
        a.play('Idle', DIR.down);
        for (const s of sparks) s.img.setVisible(false);
        ring.setVisible(false);
        // Hạt sáng bung ra (particle của Phaser) rồi tan
        const burst = keep(scene.add.particles(cx, cy, iconKey('star'), {
          speed: { min: 60, max: 160 },
          angle: { min: 0, max: 360 },
          scale: { start: a.scale / 2, end: 0 },
          alpha: { start: 1, end: 0 },
          lifespan: 900,
          quantity: opts.reduced ? 8 : 20,
          emitting: false,
        }).setDepth(DEPTH.front));
        burst.explode(opts.reduced ? 8 : 20);
      },
    },
    {
      at: T.swapAt + 60,
      run: () => {
        // D. Dạng mới hiện ra: mờ dần lên, cỡ nhích lên một bậc rồi về (cỡ phóng luôn là số nguyên)
        const S = a.scale;
        if (!opts.reduced) a.setScale(Math.max(1, S - 1));
        scene.tweens.add({ targets: a.sprite, alpha: 1, duration: 450, ease: 'Sine.easeOut' });
        if (!opts.reduced) scene.time.delayedCall(220, () => a.setScale(S));
        if (glow) scene.tweens.add({ targets: glow, outerStrength: 0, duration: T.showEnd - T.swapAt, ease: 'Sine.easeOut' });
        scene.tweens.add({ targets: dim, alpha: 0, duration: T.showEnd - T.swapAt, ease: 'Sine.easeIn' });
      },
    },
    {
      at: T.showEnd,
      run: () => {
        if (glow) a.sprite.preFX?.remove(glow);
        for (const g of made) g.destroy();
        a.setPos(a.x, a.y); // trả thứ tự vẽ theo vị trí đứng
        opts.onDone();
      },
    },
  ]);
  timeline.play();
  return timeline;
}
