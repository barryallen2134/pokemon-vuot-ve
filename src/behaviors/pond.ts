// Squirtle: đi vòng quanh bờ ao theo các điểm cố định.
import { BALANCE } from '../config/balance';
import { pondRing } from '../config/meadowLayout';
import { rand, type Behavior } from './types';

const RING = pondRing(10);

export const pond: Behavior = {
  init(w) {
    // Bắt đầu ở điểm gần nhất trên bờ
    let best = 0;
    RING.forEach((p, i) => {
      if (Math.hypot(p.x - w.actor.x, p.y - w.actor.y) < Math.hypot(RING[best].x - w.actor.x, RING[best].y - w.actor.y)) best = i;
    });
    w.mem.i = best;
  },
  update(w, world, time) {
    const a = w.actor;
    if (a.moving || time < w.next) return;
    let i = ((w.mem.i ?? 0) + 1) % RING.length;
    // Bỏ qua điểm bị chắn (cây, bụi)
    for (let k = 0; k < RING.length && world.blocked(RING[i].x, RING[i].y, a.id); k++) i = (i + 1) % RING.length;
    const p = RING[i];
    const go = () => {
      w.mem.i = i;
      w.next = a.scene.time.now + (Math.random() < 0.25 ? rand(800, 1800) : 0);
    };
    w.next = Infinity;
    a.walkTo(p.x, p.y, { speed: BALANCE.meadow.squirtleSpeed, onArrive: go, onBlocked: go });
  },
};
