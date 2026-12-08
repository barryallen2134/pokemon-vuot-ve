// Piplup: đi thẳng oai vệ, mỗi 5 giây dừng lại tạo dáng (Pose) một lần.
import { BALANCE } from '../config/balance';
import { MEADOW_LAYOUT as L } from '../config/meadowLayout';
import { DIR } from '../sprites/pmd';
import { animDurationMs } from '../sprites/pmd';
import type { Behavior, Wild } from './types';

function walkOn(w: Wild) {
  const a = w.actor;
  const dir = w.mem.dir ?? 1;
  const tx = dir > 0 ? L.bounds.right - 20 : L.bounds.left + 20;
  w.state = 'walk';
  a.walkTo(tx, a.y, {
    speed: BALANCE.meadow.piplupSpeed,
    onArrive: () => (w.mem.dir = -dir),
    onBlocked: () => (w.mem.dir = -dir),
  });
}

export const strut: Behavior = {
  init(w) {
    w.mem.dir = 1;
    w.mem.poseAt = w.actor.scene.time.now + BALANCE.meadow.piplupPoseEveryMs;
  },
  update(w, _world, time) {
    const a = w.actor;
    if (w.state === 'pose') {
      if (time < w.next) return;
      w.mem.poseAt = time + BALANCE.meadow.piplupPoseEveryMs;
      walkOn(w);
      return;
    }
    if (time >= (w.mem.poseAt ?? 0)) {
      a.stop(false);
      a.play('Pose', DIR.down, false);
      w.state = 'pose';
      w.next = time + Math.max(900, animDurationMs(a.id, 'Pose') + 300);
      return;
    }
    if (!a.moving) walkOn(w);
  },
};
