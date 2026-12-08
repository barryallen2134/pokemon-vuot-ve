// Bulbasaur: ngồi sưởi nắng 4–7 giây, rồi đi chậm sang chỗ nắng khác.
import { BALANCE } from '../config/balance';
import { MEADOW_LAYOUT as L } from '../config/meadowLayout';
import { DIR } from '../sprites/pmd';
import { pickOne, rand, type Behavior } from './types';

export const sunbathe: Behavior = {
  init(w) {
    w.mem.spot = 0;
    w.state = 'sit';
    w.actor.play('Sit', DIR.down);
    w.next = w.actor.scene.time.now + rand(...BALANCE.meadow.bulbasaurSitMs);
  },
  update(w, _world, time) {
    const a = w.actor;
    if (a.moving || time < w.next) return;
    if (w.state === 'sit') {
      const cur = w.mem.spot ?? 0;
      const next = pickOne(L.sunnySpots.map((_, i) => i).filter((i) => i !== cur));
      const p = L.sunnySpots[next];
      const sit = () => {
        w.mem.spot = next;
        w.state = 'sit';
        a.play('Sit', DIR.down);
        w.next = a.scene.time.now + rand(...BALANCE.meadow.bulbasaurSitMs);
      };
      w.state = 'walk';
      w.next = Infinity;
      a.walkTo(p.x, p.y, { speed: BALANCE.meadow.bulbasaurSpeed, onArrive: sit, onBlocked: sit });
    }
  },
};
