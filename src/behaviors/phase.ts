// Gengar: hiện 4 giây (lang thang chậm), ẩn 2 giây rồi hiện ở chỗ khác. Lúc ẩn không bấm được.
import { BALANCE } from '../config/balance';
import type { Behavior } from './types';

export const phase: Behavior = {
  init(w) {
    w.state = 'visible';
    w.next = w.actor.scene.time.now + BALANCE.meadow.gengarVisibleMs;
  },
  pickable(w) {
    return w.state === 'visible' || w.state === 'appearing';
  },
  update(w, world, time) {
    const a = w.actor;
    const m = BALANCE.meadow;
    const tweens = world.scene.tweens;
    if (w.state === 'visible') {
      if (time >= w.next) {
        w.state = 'fading';
        a.stop();
        if (world.hovered().wild === w) world.clearHover();
        tweens.addCounter({
          from: 1, to: 0, duration: 300,
          onUpdate: (t) => a.setAlpha(t.getValue() ?? 0),
          onComplete: () => {
            a.setVisible(false);
            w.state = 'hidden';
            w.next = world.scene.time.now + m.gengarHiddenMs - 300;
          },
        });
        return;
      }
      if (!a.moving && Math.random() < 0.02) {
        const t = world.randomNear(a, 20, 60);
        if (t) a.walkTo(t.x, t.y, { speed: 28 });
      }
    } else if (w.state === 'hidden' && time >= w.next) {
      const spot = world.randomFreeSpot(a.id);
      a.setPos(spot.x, spot.y);
      a.setVisible(true);
      a.setAlpha(0);
      w.state = 'appearing';
      tweens.addCounter({
        from: 0, to: 1, duration: 300,
        onUpdate: (t) => a.setAlpha(t.getValue() ?? 1),
        onComplete: () => {
          w.state = 'visible';
          w.next = world.scene.time.now + m.gengarVisibleMs - 300;
        },
      });
    }
  },
};
