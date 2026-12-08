// Eevee: nấp sau bụi cỏ, thỉnh thoảng ló ra nhìn rồi lại nấp, đôi khi chạy sang bụi khác.
import { MEADOW_LAYOUT as L } from '../config/meadowLayout';
import { DIR } from '../sprites/pmd';
import { pickOne, rand, type Behavior } from './types';

const bush = (i: number) => L.bushes[L.eeveeBushes[i] ?? 0];
const hidePos = (i: number) => ({ x: bush(i).x, y: bush(i).y - 12 });

export const hide: Behavior = {
  init(w) {
    w.mem.bush = 0;
    const p = hidePos(0);
    w.actor.setPos(p.x, p.y);
    w.state = 'hidden';
  },
  update(w, _world, time) {
    const a = w.actor;
    if (a.moving || time < w.next) return;
    const i = w.mem.bush ?? 0;
    switch (w.state) {
      case 'hidden': {
        const side = Math.random() < 0.5 ? -1 : 1;
        const b = bush(i);
        w.state = 'peeking';
        w.next = Infinity;
        const look = () => {
          a.play('LookUp', DIR.down);
          w.next = a.scene.time.now + rand(1800, 3000);
        };
        a.walkTo(b.x + side * 64, b.y + 10, { speed: 60, onArrive: look, onBlocked: look });
        return;
      }
      case 'peeking': {
        w.next = Infinity;
        const settle = () => {
          a.idle(DIR.down);
          w.state = 'hidden';
          w.next = a.scene.time.now + rand(2500, 4500);
        };
        const back = hidePos(i);
        if (Math.random() < 0.35) {
          const target = pickOne(L.eeveeBushes.map((_, k) => k).filter((k) => k !== i));
          const p = hidePos(target);
          a.walkTo(p.x, p.y, {
            speed: 80,
            onArrive: () => {
              w.mem.bush = target;
              settle();
            },
            onBlocked: () => a.walkTo(back.x, back.y, { speed: 80, onArrive: settle, onBlocked: settle }),
          });
        } else {
          a.walkTo(back.x, back.y, { speed: 60, onArrive: settle, onBlocked: settle });
        }
        return;
      }
      default:
        w.state = 'hidden';
        w.next = time + 1000;
    }
  },
};
