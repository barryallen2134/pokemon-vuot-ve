// Mimikyu: đứng dưới tán cây; chuột lại gần dưới 100 px thì lùi tối đa 60 px,
// sau 1 giây dừng hẳn để người chơi vẫn bấm được. Chuột đi xa thì từ từ về chỗ cũ.
import { BALANCE } from '../config/balance';
import { DIR } from '../sprites/pmd';
import type { Behavior } from './types';

export const shy: Behavior = {
  init(w) {
    w.mem.homeX = w.actor.x;
    w.mem.homeY = w.actor.y;
    w.state = 'home';
  },
  update(w, world, time) {
    const a = w.actor;
    const m = BALANCE.meadow;
    const homeX = w.mem.homeX ?? a.x;
    const homeY = w.mem.homeY ?? a.y;
    const p = world.pointer();
    const dist = p ? Math.hypot(p.x - a.x, p.y - a.centerY()) : Infinity;

    if (w.state === 'home' || w.state === 'returning') {
      if (dist < m.mimikyuNoticePx) {
        // Lùi ra xa chuột, không quá 60 px tính từ chỗ đứng dưới cây
        const ux = (a.x - (p?.x ?? a.x)) || 1;
        const uy = (a.y - (p?.y ?? a.y)) * 0.6;
        const len = Math.hypot(ux, uy) || 1;
        let tx = homeX + (ux / len) * m.mimikyuRetreatPx;
        let ty = homeY + (uy / len) * m.mimikyuRetreatPx;
        if (world.blocked(tx, ty, a.id)) {
          tx = homeX - (ux / len) * m.mimikyuRetreatPx * 0.5;
          ty = homeY;
        }
        w.state = 'retreat';
        w.next = time + m.mimikyuRetreatMs;
        a.walkTo(tx, ty, { speed: m.mimikyuSpeed, onArrive: () => a.idle(DIR.down), onBlocked: () => a.idle(DIR.down) });
        return;
      }
      if (w.state === 'home' && !a.moving && a.anim !== 'Idle') a.idle(DIR.down);
      return;
    }
    if (w.state === 'retreat') {
      if (time < w.next) return;
      a.stop();
      a.idle(DIR.down);
      w.state = 'frozen';
      return;
    }
    if (w.state === 'frozen' && dist > m.mimikyuNoticePx * 1.6) {
      w.state = 'returning';
      a.walkTo(homeX, homeY, {
        speed: m.mimikyuSpeed * 0.4,
        onArrive: () => {
          w.state = 'home';
          a.idle(DIR.down);
        },
        onBlocked: () => (w.state = 'home'),
      });
    }
  },
};
