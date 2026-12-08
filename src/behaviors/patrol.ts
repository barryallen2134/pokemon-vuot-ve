// Charmander: đi tuần qua lại giữa hai điểm, dừng ở hai đầu.
import { BALANCE } from '../config/balance';
import { MEADOW_LAYOUT as L } from '../config/meadowLayout';
import { DIR } from '../sprites/pmd';
import { rand, type Behavior } from './types';

export const patrol: Behavior = {
  init(w) {
    w.actor.setPos(L.patrol.a.x, L.patrol.a.y);
    w.mem.toB = 1;
  },
  update(w, _world, time) {
    const a = w.actor;
    if (a.moving || time < w.next) return;
    const toB = w.mem.toB !== 0;
    const dest = toB ? L.patrol.b : L.patrol.a;
    const arrive = () => {
      w.mem.toB = toB ? 0 : 1;
      a.idle(toB ? DIR.left : DIR.right);
      w.next = a.scene.time.now + rand(900, 1600);
    };
    w.next = Infinity;
    a.walkTo(dest.x, dest.y, { speed: BALANCE.meadow.patrolSpeed, onArrive: arrive, onBlocked: arrive });
  },
};
