// Meowth: chạy tới từng điểm lấp lánh trên cỏ, nghỉ 1 giây rồi sang điểm khác.
import { BALANCE } from '../config/balance';
import { MEADOW_LAYOUT as L } from '../config/meadowLayout';
import { DIR } from '../sprites/pmd';
import type { Behavior } from './types';

export const sparkle: Behavior = {
  init(w) {
    w.mem.i = 0;
  },
  update(w, world, time) {
    const a = w.actor;
    if (a.moving || time < w.next) return;
    let i = ((w.mem.i ?? 0) + 1 + Math.floor(Math.random() * (L.sparkles.length - 1))) % L.sparkles.length;
    for (let k = 0; k < L.sparkles.length && world.blocked(L.sparkles[i].x, L.sparkles[i].y, a.id); k++) i = (i + 1) % L.sparkles.length;
    const p = L.sparkles[i];
    const rest = () => {
      w.mem.i = i;
      a.idle(DIR.down);
      w.next = a.scene.time.now + BALANCE.meadow.meowthRestMs;
    };
    w.next = Infinity;
    a.walkTo(p.x, p.y, { speed: BALANCE.meadow.meowthSpeed, onArrive: rest, onBlocked: rest });
  },
};
