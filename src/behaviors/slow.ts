// Psyduck: đứng yên, thỉnh thoảng quay đầu; rê chuột vào thì 1 giây sau mới để ý.
import { BALANCE } from '../config/balance';
import { DIR, dirFromVector } from '../sprites/pmd';
import { pickOne, rand, type Behavior } from './types';

export const slow: Behavior = {
  update(w, world, time) {
    const a = w.actor;
    const hv = world.hovered();
    if (hv.wild === w) {
      if (w.state !== 'noticed' && time - hv.since >= BALANCE.meadow.psyduckDelayMs) {
        w.state = 'noticed';
        const p = world.pointer();
        if (p) a.play('Idle', dirFromVector(p.x - a.x, p.y - a.y));
        world.bubble(a, '?');
      }
      return;
    }
    if (w.state === 'noticed') {
      w.state = 'idle';
      w.next = time + 1500;
    }
    if (time < w.next) return;
    a.idle(pickOne([DIR.down, DIR.downLeft, DIR.downRight, DIR.left, DIR.right]));
    w.next = time + rand(4000, 8000);
  },
  onPicked(w, world) {
    // Phản ứng trễ 1 giây
    world.scene.time.delayedCall(BALANCE.meadow.psyduckDelayMs, () => {
      w.actor.idle(DIR.down);
      world.bubble(w.actor, '!');
    });
    return BALANCE.meadow.psyduckDelayMs + 350;
  },
};
