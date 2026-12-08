// Pikachu: chạy nhanh, đổi hướng liên tục.
import { BALANCE } from '../config/balance';
import { rand, type Behavior } from './types';

export const dash: Behavior = {
  init(w) {
    w.actor.sprite.anims.timeScale = 1.8;
  },
  update(w, world, time) {
    const a = w.actor;
    if (time < w.next && (a.moving || w.state === 'pause')) return;
    if (Math.random() < 0.15) {
      a.stop();
      w.state = 'pause';
      w.next = time + rand(400, 900);
      return;
    }
    const t = world.randomNear(a, 60, 160);
    w.state = 'run';
    w.next = time + rand(350, 900);
    if (t) a.walkTo(t.x, t.y, { speed: BALANCE.meadow.dashSpeed, onBlocked: () => (w.next = 0) });
  },
};
