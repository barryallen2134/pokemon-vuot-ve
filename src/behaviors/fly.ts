// Mew: bay lượn hình số 8, độ cao (lift) dao động 30–60 px, dùng animation Float.
// Bóng ở lại trên mặt đất và nhỏ đi theo shadowFor() (Actor tự lo).
import { BALANCE } from '../config/balance';
import { MEADOW_LAYOUT as L } from '../config/meadowLayout';
import { dirFromVector } from '../sprites/pmd';
import type { Behavior } from './types';

export const fly: Behavior = {
  init(w) {
    w.mem.t = 0;
    w.actor.play('Float');
  },
  update(w, _world, _time, delta) {
    if (w.state === 'picked') return;
    const a = w.actor;
    const c = L.mewLoop;
    const [lo, hi] = BALANCE.meadow.mewLift;
    const t = (w.mem.t ?? 0) + (delta / BALANCE.meadow.mewLoopMs) * Math.PI * 2;
    w.mem.t = t;
    const x = c.x + c.ax * Math.sin(t);
    const y = c.y + c.ay * Math.sin(2 * t) * 0.5;
    const dx = x - a.x;
    const dy = y - a.y;
    a.setPos(x, y);
    a.setLift(lo + ((hi - lo) * (1 + Math.sin(t * 1.5))) / 2);
    if (Math.abs(dx) + Math.abs(dy) > 0.01) {
      const d = dirFromVector(dx, dy);
      if (d !== a.dir || a.anim !== 'Float') a.play('Float', d);
    }
  },
  onPicked(w) {
    w.state = 'picked';
    w.actor.play('Float', 0);
    return 300;
  },
};
