// Một Pokémon trên màn: sprite + bóng đổ, đi tới điểm đích, đổi biểu cảm có hẹn giờ.
import Phaser from 'phaser';
import { getPokemon, type PokemonDef, type PokemonId } from '../config/pokemon';
import { DIR, bodySize, dirFromVector, playAnim } from './pmd';

export interface MoveOpts {
  speed: number;
  anim?: string;
  onArrive?: () => void;
  onBlocked?: () => void;
}

export class Actor {
  readonly id: PokemonId;
  readonly def: PokemonDef;
  readonly sprite: Phaser.GameObjects.Sprite;
  readonly shadow: Phaser.GameObjects.Image;
  readonly scale: number;
  x: number;
  y: number;
  dir: number = DIR.down;
  anim = '';
  /**
   * Trả về true nếu không được bước từ (fromX, fromY) tới (x, y).
   * Nên cho phép bước đi xa vật cản hơn, để con nào lỡ kẹt bên trong vẫn thoát ra được.
   */
  blocked: (x: number, y: number, fromX: number, fromY: number) => boolean = () => false;

  private scene: Phaser.Scene;
  private move: (MoveOpts & { tx: number; ty: number }) | null = null;
  private exprTimer: Phaser.Time.TimerEvent | null = null;
  private body: { w: number; h: number };

  constructor(scene: Phaser.Scene, id: PokemonId, x: number, y: number, scale = 1) {
    this.scene = scene;
    this.id = id;
    this.def = getPokemon(id);
    this.scale = scale;
    this.x = x;
    this.y = y;
    this.body = bodySize(id);
    this.shadow = scene.add.image(x, y, 'obj:shadow').setAlpha(0.25).setScale(scale * Math.max(0.8, this.body.w / 40));
    this.sprite = scene.add.sprite(x, y, '__DEFAULT').setScale(scale);
    this.setPos(x, y);
    this.idle();
  }

  setPos(x: number, y: number) {
    this.x = x;
    this.y = y;
    this.sprite.setPosition(Math.round(x), Math.round(y));
    this.shadow.setPosition(Math.round(x), Math.round(y) + this.scale);
    this.sprite.setDepth(y);
    this.shadow.setDepth(y - 0.5);
  }

  play(anim: string, dir = this.dir, loop = true) {
    this.anim = anim;
    this.dir = dir;
    playAnim(this.sprite, this.id, anim, dir, loop);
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

  /** Điểm trên đầu (để đặt hiệu ứng, nhãn tên). */
  headY(): number {
    return this.y - Math.min(this.body.h * 0.5, 34) * this.scale;
  }

  /** Điểm chuột có trúng thân hình không (thân nằm phía trên điểm chân). */
  hitTest(px: number, py: number): boolean {
    if (!this.sprite.visible || this.sprite.alpha < 0.3) return false;
    const halfW = Math.max(10, Math.min(this.body.w * 0.32, 22)) * this.scale;
    const top = this.headY() - 2 * this.scale;
    return Math.abs(px - this.x) <= halfW && py >= top && py <= this.y + 4 * this.scale;
  }

  setVisible(v: boolean) {
    this.sprite.setVisible(v);
    this.shadow.setVisible(v);
  }

  setAlpha(a: number) {
    this.sprite.setAlpha(a);
    this.shadow.setAlpha(0.25 * a);
  }

  destroy() {
    this.cancelExpression();
    this.sprite.destroy();
    this.shadow.destroy();
  }
}
