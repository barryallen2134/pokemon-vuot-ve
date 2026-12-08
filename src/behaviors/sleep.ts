// Snorlax: ngủ chắn giữa đường mòn, không bao giờ dậy.
import { MEADOW_LAYOUT as L } from '../config/meadowLayout';
import type { Behavior } from './types';

export const sleep: Behavior = {
  init(w) {
    const x = w.actor.x;
    w.actor.setPos(x, Math.round(L.pathY(x)) + 4);
  },
  update(w) {
    if (w.actor.anim !== 'Sleep') w.actor.play('Sleep');
  },
  onPicked() {
    return 300;
  },
};
