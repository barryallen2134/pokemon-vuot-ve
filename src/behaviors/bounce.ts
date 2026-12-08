// Jigglypuff: nhảy tưng tưng một chỗ, thỉnh thoảng nhích sang bên cạnh.
import { BALANCE } from '../config/balance';
import { DIR } from '../sprites/pmd';
import { rand, type Behavior } from './types';

export const bounce: Behavior = {
  init(w) {
    w.mem.homeX = w.actor.x;
    w.mem.homeY = w.actor.y;
    w.actor.play('Hop', DIR.down);
  },
  update(w, world, time) {
    const a = w.actor;
    if (a.moving || time < w.next) return;
    if (w.state === 'idle' && Math.random() < 0.6) {
      a.play('Hop', a.dir);
      w.state = 'hop';
      w.next = time + rand(3000, 6000);
      return;
    }
    const t = { x: (w.mem.homeX ?? a.x) + rand(-44, 44), y: (w.mem.homeY ?? a.y) + rand(-24, 24) };
    w.state = 'idle';
    if (world.blocked(t.x, t.y, a.id)) {
      w.next = time + 500;
      return;
    }
    w.next = Infinity;
    a.walkTo(t.x, t.y, {
      speed: BALANCE.meadow.walkSpeed,
      onArrive: () => {
        a.play('Hop', DIR.down);
        w.state = 'hop';
        w.next = a.scene.time.now + rand(3000, 6000);
      },
      onBlocked: () => (w.next = a.scene.time.now + 500),
    });
  },
};
