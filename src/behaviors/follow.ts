// Togepi: lạch bạch đi theo con gần nhất, dừng khi còn cách 70 px.
import { BALANCE } from '../config/balance';
import { rand, type Behavior } from './types';

export const follow: Behavior = {
  update(w, world, time) {
    const a = w.actor;
    if (time < w.next) return;
    w.next = time + 400; // xem lại mục tiêu mỗi 0,4 giây
    let target = null;
    let best = Infinity;
    for (const o of world.others(w)) {
      const d = Math.hypot(o.actor.x - a.x, o.actor.y - a.y);
      if (d < best) {
        best = d;
        target = o.actor;
      }
    }
    const stop = BALANCE.meadow.togepiStopPx;
    if (!target) {
      if (!a.moving) {
        const t = world.randomNear(a, 40, 120);
        if (t) a.walkTo(t.x, t.y, { speed: BALANCE.meadow.togepiSpeed });
        w.next = time + rand(1500, 3000);
      }
      return;
    }
    if (best <= stop) {
      if (a.moving) a.stop();
      a.faceToward(target.x, target.y);
      return;
    }
    // Đi tới điểm cách mục tiêu đúng 70 px
    const k = (best - stop) / best;
    const tx = a.x + (target.x - a.x) * k;
    const ty = a.y + (target.y - a.y) * k;
    a.walkTo(tx, ty, { speed: BALANCE.meadow.togepiSpeed, onBlocked: () => (w.next = a.scene.time.now + 1200) });
  },
};
