// Dự phòng: đi lang thang, nghỉ một lúc rồi đi tiếp.
import { BALANCE } from '../config/balance';
import { rand, type Behavior } from './types';

export const wander: Behavior = {
  update(w, world, time) {
    const a = w.actor;
    if (a.moving || time < w.next) return;
    const t = world.randomNear(a, 60, 160);
    const rest = () => (w.next = a.scene.time.now + rand(1200, 3500));
    w.next = Infinity;
    if (t) a.walkTo(t.x, t.y, { speed: BALANCE.meadow.walkSpeed, onArrive: rest, onBlocked: rest });
    else rest();
  },
};
