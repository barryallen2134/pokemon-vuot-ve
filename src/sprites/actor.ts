// Một Pokémon trên màn: sprite + bóng đổ, đi tới điểm đích, đổi biểu cảm có hẹn giờ.
// Vị trí (x, y) là điểm chân chạm đất: y chính là groundY trong UPGRADE.
import Phaser from 'phaser';
import { getPokemon, type PokemonDef, type PokemonId } from '../config/pokemon';
import type { SpriteId } from '../config/evolution';
import { MIN_HIT_SIZE, shadowFor, spriteY } from '../config/view';
import { DIR, bodySize, dirFromVector, playAnim } from './pmd';

export interface MoveOpts {
  speed: number;
  anim?: string;
  onArrive?: () => void;
  onBlocked?: () => void;
}

export class Actor {
  /** Loài gốc: cũng là ID của con này (tim, phòng, Album). */
  readonly id: PokemonId;
  readonly def: PokemonDef;
  /** Sprite đang vẽ: loài gốc hoặc dạng tiến hóa (docs/TIEN-HOA.md). Tính cách và biểu cảm vẫn theo `def`. */
  look: SpriteId;
  readonly sprite: Phaser.GameObjects.Sprite;
  readonly shadow: Phaser.GameObjects.Image;
  /** Cỡ phóng, luôn là số nguyên. */
  scale: number;
  x: number;
  /** groundY: chỗ chân chạm đất. Thứ tự vẽ, bóng và xa gần đều tính từ số này. */
  y: number;
  /** Độ cao so với mặt đất (con bay). */
  lift = 0;
  dir: number = DIR.down;
  anim = '';
  /**
   * Trả về true nếu không được bước từ (fromX, fromY) tới (x, y).
   * Nên cho phép bước đi xa vật cản hơn, để con nào lỡ kẹt bên trong vẫn thoát ra được.
   */
  blocked: (x: number, y: number, fromX: number, fromY: number) => boolean = () => false;

  readonly scene: Phaser.Scene;
  private move: (MoveOpts & { tx: number; ty: number }) | null = null;
  private exprTimer: Phaser.Time.TimerEvent | null = null;
  private body: { w: number; h: number };
  private shadowAlpha = 1;

  constructor(scene: Phaser.Scene, id: PokemonId, x: number, groundY: number, scale = 1, look: SpriteId = id) {
    this.scene = scene;
    this.id = id;
    this.def = getPokemon(id);
    this.look = look;
    this.scale = Math.max(1, Math.round(scale));
    this.x = x;
    this.y = groundY;
    this.body = bodySize(look);
    this.shadow = scene.add.image(x, groundY, 'obj:shadow');
    this.sprite = scene.add.sprite(x, groundY, '__DEFAULT');
    this.setScale(this.scale);
    this.idle();
  }

  get groundY(): number {
    return this.y;
  }

  /** Đổi cỡ phóng (làm tròn thành số nguyên). */
  setScale(scale: number) {
    this.scale = Math.max(1, Math.round(scale));
    this.sprite.setScale(this.scale);
    this.place();
  }

  setPos(x: number, groundY: number) {
    this.x = x;
    this.y = groundY;
    this.place();
  }

  setLift(lift: number) {
    this.lift = lift;
    this.place();
  }

  /** Đặt sprite bằng spriteY(), bóng tại groundY, thứ tự vẽ theo groundY. */
  private place() {
    const s = shadowFor(this.scale, this.lift);
    this.sprite.setPosition(Math.round(this.x), spriteY(this.y, this.scale, this.lift));
    this.shadow.setPosition(Math.round(this.x), Math.round(this.y)).setDisplaySize(s.width, s.height);
    this.shadow.setAlpha(s.alpha * this.shadowAlpha);
    this.sprite.setDepth(this.y);
    this.shadow.setDepth(this.y - 0.5);
  }

  play(anim: string, dir = this.dir, loop = true) {
    this.anim = anim;
    this.dir = dir;
    playAnim(this.sprite, this.look, anim, dir, loop);
  }

  /** Đổi sang sprite của dạng khác (tiến hóa), giữ vị trí, cỡ và hướng. */
  setLook(look: SpriteId) {
    this.look = look;
    this.body = bodySize(look);
    const anim = this.anim || this.def.idle[1];
    this.anim = '';
    this.play(anim, this.dir);
    this.place();
  }

  /** Animation khi không làm gì (Snorlax là Sleep). */
  idle(dir = this.dir) {
    this.play(this.def.idle[1], dir);
  }

  face(dir: number) {
    this.play(this.anim || this.def.idle[1], dir);
  }

  faceToward(x: number, y: number) {
    this.face(dirFromVector(x - this.x, y - this.y));
  }

  walkTo(tx: number, ty: number, opts: MoveOpts) {
    this.cancelExpression();
    this.move = { ...opts, tx, ty };
    this.play(opts.anim ?? 'Walk', dirFromVector(tx - this.x, ty - this.y));
  }

  stop(goIdle = true) {
    this.move = null;
    if (goIdle) this.idle();
  }

  get moving(): boolean {
    return this.move !== null;
  }

  update(dtMs: number) {
    const m = this.move;
    if (!m) return;
    const dx = m.tx - this.x;
    const dy = m.ty - this.y;
    const dist = Math.hypot(dx, dy);
    const step = (m.speed * dtMs) / 1000;
    if (dist <= step) {
      this.setPos(m.tx, m.ty);
      this.move = null;
      this.idle();
      m.onArrive?.();
      return;
    }
    const nx = this.x + (dx / dist) * step;
    const ny = this.y + (dy / dist) * step;
    if (this.blocked(nx, ny, this.x, this.y)) {
      this.move = null;
      this.idle();
      m.onBlocked?.();
      return;
    }
    this.setPos(nx, ny);
    const d = dirFromVector(dx, dy);
    if (d !== this.dir) this.play(m.anim ?? 'Walk', d);
  }

  /** Đổi sang animation biểu cảm trong `ms` rồi quay về bình thường. */
  express(anim: string, ms: number, onDone?: () => void) {
    this.move = null;
    this.cancelExpression();
    this.play(anim, DIR.down);
    this.exprTimer = this.scene.time.delayedCall(ms, () => {
      this.exprTimer = null;
      this.idle(DIR.down);
      onDone?.();
    });
  }

  cancelExpression() {
    this.exprTimer?.remove(false);
    this.exprTimer = null;
  }

  get expressing(): boolean {
    return this.exprTimer !== null;
  }

  /** Tâm khung sprite trên màn hình. */
  centerY(): number {
    return spriteY(this.y, this.scale, this.lift);
  }

  /** Điểm trên đầu (để đặt hiệu ứng, nhãn tên). */
  headY(): number {
    return this.centerY() - Math.min(this.body.h * 0.4, 26) * this.scale;
  }

  /** Vùng bấm: tối thiểu MIN_HIT_SIZE, tâm cao hơn tâm khung 8 * scale px, đặt theo thân. */
  hitBox(): { x: number; y: number; w: number; h: number } {
    const w = Math.max(MIN_HIT_SIZE, this.body.w * 0.6 * this.scale);
    const h = Math.max(MIN_HIT_SIZE, this.body.h * 0.6 * this.scale);
    return { x: this.x, y: this.centerY() - 8 * this.scale, w, h };
  }

  /** Điểm chuột (tọa độ thế giới) có trúng thân hình không. */
  hitTest(px: number, py: number): boolean {
    if (!this.sprite.visible || this.sprite.alpha < 0.3) return false;
    const b = this.hitBox();
    return Math.abs(px - b.x) <= b.w / 2 && Math.abs(py - b.y) <= b.h / 2;
  }

  setVisible(v: boolean) {
    this.sprite.setVisible(v);
    this.shadow.setVisible(v);
  }

  setAlpha(a: number) {
    this.sprite.setAlpha(a);
    this.shadowAlpha = a;
    this.place();
  }

  destroy() {
    this.cancelExpression();
    this.sprite.destroy();
    this.shadow.destroy();
  }
}

/** Trong các con trúng chuột, chọn con gần người chơi hơn (groundY lớn hơn). */
export function pickNearest<T>(items: readonly T[], actorOf: (t: T) => Actor, x: number, y: number): T | null {
  let best: T | null = null;
  for (const it of items) {
    const a = actorOf(it);
    if (!a.hitTest(x, y)) continue;
    if (!best || a.y > actorOf(best).y) best = it;
  }
  return best;
}
