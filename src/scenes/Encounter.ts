import Phaser from 'phaser';
import { BALANCE } from '../config/balance';
import { POKEMON, expressionFor, isPokemonId, type PokemonId } from '../config/pokemon';
import { engine, ensureGestureInput, setGesturePanelCovered, setGesturePanelMode, setGesturePanelVisible } from '../gesture';
import type { GestureLabel } from '../gesture/types';
import { applyTrust, canTakeBall, reactionTo, trustDelta } from '../logic/rules';
import { afterMiss, catchChance, chanceWord, rollCatch, type CatchRoll } from '../logic/catch';
import { params } from '../state/params';
import { Actor } from '../sprites/actor';
import { GROUND_TOP, WORLD_PIXEL } from '../sprites/meadowArt';
import { ENCOUNTER_HAND, ENCOUNTER_SPOT, ENCOUNTER_UI } from '../config/encounterLayout';
import { MEADOW_LAYOUT } from '../config/meadowLayout';
import { SCALE, VIEW, spriteY } from '../config/view';
import { SHADOW_ALPHA, hex } from '../config/palette';
import { prefersReducedMotion } from '../ui/motion';
import { reactionEffect, starBurst } from '../sprites/effects';
import { iconKey } from '../sprites/pixelArt';
import { DIR } from '../sprites/pmd';
import { markFled } from '../state/runtime';
import { save } from '../state/save';
import { sfx } from '../audio/sfx';
import { music } from '../audio/music';
import { MUSIC } from '../config/audio';
import { h, mountUI, placeRect } from '../ui/dom';
import { difficultyTag, icon, muteButton, portrait, scoreBar } from '../ui/hud';

type State = 'petting' | 'aiming' | 'throwing' | 'shaking' | 'caught' | 'escaped';

/** Nội dung khung lời dẫn. actions bỏ trống thì giữ nguyên các nút đang có. */
interface Message {
  title?: string;
  text?: string;
  actions?: HTMLElement[];
  wide?: boolean;
}

/** Lời "Trượt rồi!" hiện bao lâu trước khi về lời dẫn của trạng thái tiếp theo. */
const MISS_NOTE_MS = 1500;

/** Chỗ Pokémon đứng (x, groundY) trên ụ cỏ và chỗ tay cầm bóng (docs/FIX-ENCOUNTER.md). */
const SPOT = ENCOUNTER_SPOT;
const HAND = { x: ENCOUNTER_HAND.x, y: ENCOUNTER_HAND.y };
/** Mặt đất dưới tay cầm bóng (bóng đổ của bóng bắt đầu từ đây). */
const HAND_GROUND = ENCOUNTER_HAND.groundY;
/** Cỡ phóng Pokémon (số nguyên). */
const S = SCALE.encounter;
/** Cỡ phóng hiệu ứng pixel. */
const FX = 4;
/** Bóng ném: to khi ở gần người chơi, nhỏ dần khi bay tới Pokémon (số nguyên). */
const BALL_NEAR = 6;
const BALL_FAR = 3;
/** Camera nhẹ khi vào màn và lệch nền theo chuột (docs/UPGRADE.md mục 4). */
const ZOOM_TO = 1.05;
const ZOOM_MS = 400;
const PARALLAX_MAX = 6;

/** Màn Làm quen và ném bóng. */
export class EncounterScene extends Phaser.Scene {
  private id: PokemonId = 'eevee';
  private actor!: Actor;
  private state: State = 'petting';
  private trust = 0;
  private balls = 0;
  /** Số lần ném trượt trong lần gặp này: mỗi lần trượt, lần ném sau dễ hơn (docs/TI-LE-BAT.md). */
  private misses = 0;
  /** Kết quả cú ném đang bay, tung trước khi bóng lắc để số lần lắc khớp kết quả. */
  private roll: CatchRoll | null = null;
  private ball: Phaser.GameObjects.Image | null = null;
  private ballShadow: Phaser.GameObjects.Image | null = null;
  private bob: Phaser.Tweens.Tween | null = null;
  private clouds?: Phaser.GameObjects.TileSprite;
  /** Các lớp nền xa lệch theo chuột: [ảnh, x gốc, hệ số]. */
  private farLayers: { obj: Phaser.GameObjects.Components.Transform; x: number; y: number; k: number }[] = [];
  private parallax = { x: 0, y: 0 };
  private reduced = false;
  /** Tăng mỗi lần đổi lời dẫn, để lời cũ hẹn giờ không ghi đè lời mới. */
  private msgSerial = 0;
  /** Lời dẫn của trạng thái hiện tại, để trả lại sau lời "Trượt rồi!". */
  private stateMsg: Message = {};

  private ui!: {
    portrait: ReturnType<typeof portrait>;
    trust: ReturnType<typeof scoreBar>;
    trustText: HTMLElement;
    chance: HTMLElement;
    balls: HTMLElement;
    leave: HTMLButtonElement;
    hint: HTMLElement;
    actions: HTMLElement;
    bottom: HTMLElement;
  };

  constructor() {
    super('Encounter');
  }

  init(data: { id?: unknown }) {
    this.id = isPokemonId(data?.id) ? data.id : 'eevee';
  }

  create() {
    this.state = 'petting';
    this.trust = BALANCE.trustStart;
    this.balls = BALANCE.ballsPerEncounter;
    this.misses = 0;
    this.roll = null;
    this.ball = null;
    this.bob = null;
    this.input.enabled = true;

    this.ballShadow = null;
    this.reduced = prefersReducedMotion();
    this.buildBackdrop();
    this.actor = new Actor(this, this.id, SPOT.x, SPOT.y, S);
    this.actor.idle(DIR.down);
    this.actor.setAlpha(0);
    this.tweens.addCounter({ from: 0, to: 1, duration: 400, onUpdate: (t) => this.actor.setAlpha(t.getValue() ?? 1) });
    this.cameras.main.fadeIn(250);
    if (!this.reduced) this.cameras.main.zoomTo(ZOOM_TO, ZOOM_MS, 'Sine.easeOut');

    this.buildHud();
    this.setState('petting');

    // Nhạc nhỏ lại để nghe rõ tiếng vuốt và tiếng ném bóng (docs/POKEPAT-NHAC.md)
    music.setVolume(MUSIC.encounterVolume);

    void ensureGestureInput();
    setGesturePanelVisible(true, 'dock');
    engine.setMode('pet');
    engine.onPet = (label) => this.onPet(label);
    engine.onThrow = () => this.onThrow();

    // Phím tắt cho nút bấm (không phải nguồn động tác)
    const kb = this.input.keyboard;
    kb?.on('keydown-B', () => this.takeBall());
    kb?.on('keydown-ESC', () => this.backToPetting());

    this.events.once('shutdown', () => {
      engine.onPet = () => {};
      engine.onThrow = () => {};
      engine.setMode('pet');
      music.setVolume(MUSIC.volume);
      setGesturePanelCovered(false);
      setGesturePanelMode('pet');
      setGesturePanelVisible(false);
      kb?.off('keydown-B');
      kb?.off('keydown-ESC');
      this.actor.destroy();
    });
  }

  /** Nền cùng phong cách đồng cỏ: trời, mây, núi, đồi lệch nhẹ theo chuột; mặt đất có ụ cỏ. */
  private buildBackdrop() {
    const G = WORLD_PIXEL;
    this.farLayers = [];
    this.parallax = { x: 0, y: 0 };
    const far = (key: string, x: number, depth: number, k: number) => {
      const img = this.add.image(x, 0, key).setOrigin(0).setScale(G).setDepth(depth);
      this.farLayers.push({ obj: img, x, y: 0, k });
    };
    this.add.image(0, 0, 'meadow:sky').setOrigin(0).setScale(G).setDepth(-140);
    const cloudTex = this.textures.get('meadow:clouds').getSourceImage();
    this.clouds = this.add.tileSprite(0, 8, VIEW.width / G, cloudTex.height, 'meadow:clouds').setOrigin(0).setScale(G).setDepth(-135);
    far('meadow:mountains', -120, -130, 0.5);
    far('meadow:hills', -240, -120, 1);
    this.add.image(0, GROUND_TOP, 'encounter:ground').setOrigin(0).setScale(G).setDepth(-100);
    // Vài cây bụi phía xa, không lệch theo chuột vì đứng trên mặt đất
    for (const t of [{ x: 96, y: 290, k: 'obj:tree0' }, { x: 850, y: 290, k: 'obj:tree1' }, { x: 230, y: 300, k: 'obj:bush' }, { x: 730, y: 304, k: 'obj:bush' }]) {
      const tree = t.k !== 'obj:bush';
      this.add.image(t.x, t.y, t.k).setOrigin(0.5, tree ? 52 / 54 : 18 / 20).setScale(3).setDepth(t.y);
    }
  }

  update(_time: number, delta: number) {
    if (this.clouds) this.clouds.tilePositionX += (MEADOW_LAYOUT.cloudDriftPx * delta) / 1000 / WORLD_PIXEL;
    if (this.reduced) return;
    const p = this.input.activePointer;
    const tx = Phaser.Math.Clamp(p.x / VIEW.width - 0.5, -0.5, 0.5) * 2;
    const ty = Phaser.Math.Clamp(p.y / VIEW.height - 0.5, -0.5, 0.5) * 2;
    const ease = Math.min(1, delta / 200);
    this.parallax.x += (tx - this.parallax.x) * ease;
    this.parallax.y += (ty - this.parallax.y) * ease;
    for (const l of this.farLayers) {
      l.obj.setPosition(Math.round(l.x - this.parallax.x * PARALLAX_MAX * l.k), Math.round(l.y - this.parallax.y * PARALLAX_MAX * 0.5 * l.k));
    }
    if (this.clouds) this.clouds.setX(Math.round(-this.parallax.x * PARALLAX_MAX * 0.3));
  }

  // ---------------------------------------------------------------------------
  // Máy trạng thái
  // ---------------------------------------------------------------------------

  /** Mọi lời dẫn đi qua đây (docs/FIX-ENCOUNTER.md, bảng "Từng bước hiện gì"). */
  private setMessage({ title, text, actions, wide }: Message) {
    this.msgSerial++;
    this.ui.hint.replaceChildren(...(title ? [h('b', {}, title)] : []), ...(text ? [text] : []));
    if (actions) this.ui.actions.replaceChildren(...actions);
    if (wide !== undefined) this.ui.bottom.classList.toggle('wide', wide);
  }

  /** Nút "Rời đi": dùng được khi vuốt ve và nhắm, khóa khi bóng bay hoặc lắc, ẩn khi có kết quả. */
  private setLeave(mode: 'on' | 'off' | 'hidden') {
    const b = this.ui.leave;
    b.disabled = mode !== 'on';
    b.style.display = mode === 'hidden' ? 'none' : '';
  }

  private setState(s: State) {
    this.state = s;
    const name = this.actor.def.name;
    let msg: Message = {};

    if (s === 'petting') {
      this.hideHandBall();
      const ready = canTakeBall(this.trust);
      const ballBtn = h('button', { class: `btn good${ready ? ' glow' : ''}`, onclick: () => this.takeBall(), title: 'Phím B' }, 'Lấy bóng (B)');
      ballBtn.disabled = !ready;
      msg = ready
        ? this.id === 'mew'
          ? { title: 'Mew rất khó bắt!', text: 'Mỗi lần ném chỉ có chút xíu cơ hội.', actions: [ballBtn] }
          : { title: `${name} tin bạn rồi!`, text: 'Lấy bóng ngay, hoặc vuốt ve thêm để chắc ăn hơn.', actions: [ballBtn] }
        : { text: `Thử các động tác và xem biểu cảm của ${name} để đoán bạn ấy thích gì.`, actions: [ballBtn] };
      this.setLeave('on');
      setGesturePanelMode('pet');
    } else if (s === 'aiming') {
      this.showHandBall();
      msg = {
        title: 'Nắm tay rồi xòe tay',
        text: 'Bàn phím: giữ 4, rồi nhanh tay giữ 5.',
        actions: [h('button', { class: 'btn ghost', onclick: () => this.backToPetting(), title: 'Phím Esc' }, 'Quay lại vuốt ve (Esc)')],
      };
      this.setLeave('on');
      setGesturePanelMode('throw');
    } else if (s === 'throwing' || s === 'shaking') {
      msg = { title: s === 'throwing' ? 'Ném!' : 'Hồi hộp quá...', actions: [] };
      this.setLeave('off');
      setGesturePanelMode('idle');
    }
    this.stateMsg = msg;
    this.setMessage({ ...msg, wide: false });
    this.renderChance();
  }

  private onPet(label: GestureLabel) {
    if (this.state !== 'petting') return;
    const def = this.actor.def;
    const reaction = reactionTo(def, label);
    const [emotion, anim] = expressionFor(def, label);
    this.ui.portrait.set(this.id, emotion);
    this.actor.express(anim, BALANCE.expressionMs, () => {
      if (this.state === 'petting' || this.state === 'aiming') this.ui.portrait.set(this.id, def.idle[0]);
    });
    const wasReady = canTakeBall(this.trust);
    this.trust = applyTrust(this.trust, trustDelta(def, label));
    this.renderTrust();
    reactionEffect(this, reaction, this.actor.x, this.actor.headY(), FX);
    sfx[reaction]();

    if (this.trust <= 0) {
      this.state = 'escaped';
      this.time.delayedCall(700, () => this.escape());
      return;
    }
    if (wasReady !== canTakeBall(this.trust)) this.setState('petting');
  }

  private takeBall() {
    if (this.state !== 'petting' || !canTakeBall(this.trust)) return;
    sfx.takeBall();
    engine.setMode('throw');
    this.setState('aiming');
  }

  /** Về vuốt ve; sau đó phải lên lại mốc 60 mới lấy bóng được (kể cả khi đang ngắm dưới mốc do trượt). */
  private backToPetting() {
    if (this.state !== 'aiming') return;
    engine.setMode('pet');
    this.setState('petting');
  }

  private leave() {
    if (this.state !== 'petting' && this.state !== 'aiming') return;
    engine.setMode('pet');
    this.go('Meadow');
  }

  // ---------------------------------------------------------------------------
  // Ném bóng
  // ---------------------------------------------------------------------------

  private showHandBall() {
    if (!this.ball) {
      this.ball = this.add.image(HAND.x, HAND.y + 60, iconKey('ball')).setScale(BALL_NEAR).setDepth(9000);
      this.tweens.add({ targets: this.ball, y: HAND.y, duration: 250, ease: 'Back.easeOut' });
    }
    if (!this.ballShadow) {
      this.ballShadow = this.add.image(HAND.x, HAND_GROUND, 'obj:shadow').setAlpha(SHADOW_ALPHA).setDepth(8999);
    }
    this.setBallShadow(HAND.x, HAND_GROUND, BALL_NEAR);
    this.bob?.remove();
    this.ball.setPosition(HAND.x, this.ball.y).setAngle(0).setAlpha(1).setScale(BALL_NEAR);
    this.bob = this.tweens.add({ targets: this.ball, y: HAND.y - 6, duration: 450, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', delay: 260 });
  }

  private hideHandBall() {
    this.bob?.remove();
    this.bob = null;
    this.ball?.destroy();
    this.ball = null;
    this.ballShadow?.destroy();
    this.ballShadow = null;
  }

  /** Bóng đổ của quả bóng trên mặt đất, to nhỏ theo cỡ bóng. */
  private setBallShadow(x: number, groundY: number, scale: number) {
    this.ballShadow?.setPosition(Math.round(x), Math.round(groundY)).setDisplaySize(10 * scale, 3 * scale).setVisible(true);
  }

  private onThrow() {
    if (this.state !== 'aiming' || !this.ball) return;
    this.setState('throwing');
    this.bob?.remove();
    this.bob = null;
    this.balls -= 1;
    this.renderBalls();
    sfx.throw();

    const ball = this.ball;
    const a = this.actor;
    const p0 = { x: ball.x, y: ball.y };
    const target = { x: a.x, y: a.centerY() };
    // Bóng bay từ góc phải dưới vào Pokémon, đỉnh đường cong ở y = 60
    const ctrl = { x: (p0.x + target.x) / 2, y: 60 };
    this.tweens.addCounter({
      from: 0,
      to: 1,
      duration: 600,
      ease: 'Sine.easeIn',
      onUpdate: (tw) => {
        const t = tw.getValue() ?? 0;
        const u = 1 - t;
        ball.setPosition(
          u * u * p0.x + 2 * u * t * ctrl.x + t * t * target.x,
          u * u * p0.y + 2 * u * t * ctrl.y + t * t * target.y,
        );
        ball.setAngle(t * 720);
        const s = Math.round(BALL_NEAR + (BALL_FAR - BALL_NEAR) * t);
        ball.setScale(s);
        this.setBallShadow(ball.x, HAND_GROUND + (SPOT.y + 6 - HAND_GROUND) * t, s);
      },
      onComplete: () => this.absorb(),
    });
  }

  /** Con vật lóe sáng rồi thu nhỏ vào bóng, bóng rơi xuống đất. */
  private absorb() {
    const ball = this.ball!;
    const a = this.actor;
    // Tung kết quả trước khi lắc: bắt được thì lắc 3 lần, trượt sát lắc nhiều hơn trượt xa
    this.roll = rollCatch(this.trust, a.def.difficulty, this.misses, Math.random, this.id);
    a.cancelExpression();
    sfx.capture();
    // Lóe sáng bằng một vòng tròn trắng phía sau, không tô màu lên sprite
    const flash = this.add.circle(a.x, a.centerY(), 20 * S, hex('cloud'), 0.9).setDepth(a.y - 1);
    this.tweens.add({ targets: flash, alpha: 0, scale: 0.3, duration: 360, onComplete: () => flash.destroy() });
    a.shadow.setVisible(false);
    this.tweens.add({
      targets: a.sprite,
      scale: 0,
      x: ball.x,
      y: ball.y,
      duration: 320,
      ease: 'Cubic.easeIn',
      onComplete: () => a.sprite.setVisible(false),
    });
    this.tweens.add({
      targets: ball,
      y: ball.y - 28,
      angle: 0,
      duration: 260,
      ease: 'Sine.easeOut',
      onComplete: () => {
        this.tweens.add({
          targets: ball,
          y: SPOT.y - 6 * BALL_FAR,
          duration: 520,
          ease: 'Bounce.easeOut',
          onComplete: () => this.shake(),
        });
      },
    });
  }

  private shake() {
    this.setState('shaking');
    const ball = this.ball!;
    const shakes = this.roll?.shakes ?? 3;
    let n = 0;
    const once = () => {
      if (n >= shakes) {
        this.time.delayedCall(350, () => this.result());
        return;
      }
      n++;
      sfx.shake();
      this.tweens.chain({
        targets: ball,
        tweens: [
          { angle: -24, duration: 110, ease: 'Sine.easeOut' },
          { angle: 24, duration: 180, ease: 'Sine.easeInOut' },
          { angle: 0, duration: 110, ease: 'Sine.easeIn' },
        ],
        onComplete: () => this.time.delayedCall(380, once),
      });
    };
    this.time.delayedCall(450, once);
  }

  /** Dùng kết quả đã tung trong absorb(), không tung lại. */
  private result() {
    const caught = this.roll?.caught ?? false;
    this.roll = null;
    if (caught) this.caught();
    else this.miss();
  }

  private caught() {
    this.state = 'caught';
    const ball = this.ball!;
    sfx.caught();
    starBurst(this, ball.x, ball.y, FX);
    this.tweens.add({ targets: ball, scale: BALL_FAR + 1, duration: 120, yoyo: true });
    save.addCaught(this.id);
    this.ui.portrait.set(this.id, 'Happy');

    const count = save.caughtCount();
    const def = this.actor.def;
    this.setLeave('hidden');
    setGesturePanelCovered(true);
    this.setMessage({
      title: `Đã thu phục ${def.name}!`,
      text: `Bạn ấy đã về nhà bạn (${count}/${POKEMON.length}).`,
      actions: [
        h('button', { class: 'btn good', onclick: () => this.go('Home') }, 'Về nhà'),
        h('button', { class: 'btn ghost', onclick: () => this.go('Meadow') }, 'Ra đồng cỏ'),
      ],
      wide: true,
    });

    if (count >= POKEMON.length && !save.congratsShown) {
      save.markCongratsShown();
      this.time.delayedCall(1400, () => this.congrats());
    }
  }

  private miss() {
    const ball = this.ball!;
    const a = this.actor;
    sfx.miss();
    // Bóng bật mở, con vật thoát ra
    this.ballShadow?.setVisible(false);
    this.tweens.add({ targets: ball, alpha: 0, scale: BALL_FAR + 2, duration: 250, onComplete: () => this.hideHandBall() });
    a.sprite.setVisible(true).setPosition(ball.x, ball.y).setScale(0);
    this.tweens.add({
      targets: a.sprite,
      scale: S,
      x: SPOT.x,
      y: spriteY(SPOT.y, S),
      duration: 300,
      ease: 'Back.easeOut',
      onComplete: () => {
        a.shadow.setVisible(true);
        a.setPos(SPOT.x, SPOT.y);
        a.play('Hurt', DIR.down, false);
        this.time.delayedCall(500, () => a.idle(DIR.down));
      },
    });

    this.misses += 1;
    const res = afterMiss(this.trust, this.balls);
    this.trust = res.trust;
    this.renderTrust();
    if (res.next === 'escaped') {
      this.state = 'escaped';
      this.setMessage({ title: 'Trượt rồi!', text: `${a.def.name} thoát ra khỏi bóng.` });
      this.time.delayedCall(800, () => this.escape());
      return;
    }
    // Còn bóng thì ném tiếp ngay, kể cả khi tin tưởng tụt dưới 60
    this.time.delayedCall(450, () => {
      engine.setMode('throw');
      // Nút của aiming; lời "Trượt rồi!" giữ 1,5 giây rồi về lời của aiming
      this.setState('aiming');
      // Mew không được cộng thêm khi trượt (docs/TI-LE-BAT-MEW.md), nên không hứa "dễ trúng hơn"
      const text = this.id === 'mew' ? 'Mew là huyền thoại, cứ thử tiếp nhé.' : 'Lần sau dễ trúng hơn.';
      this.setMessage({ title: 'Trượt rồi!', text });
      const serial = this.msgSerial;
      this.time.delayedCall(MISS_NOTE_MS, () => {
        if (this.msgSerial === serial) this.setMessage({ title: this.stateMsg.title, text: this.stateMsg.text });
      });
    });
  }

  /** Bỏ chạy khỏi màn hình; 20 giây sau mới xuất hiện lại ở đồng cỏ. */
  private escape() {
    this.state = 'escaped';
    engine.setMode('pet');
    this.hideHandBall();
    markFled(this.id);
    sfx.flee();
    const a = this.actor;
    const def = a.def;
    a.cancelExpression();
    this.ui.portrait.set(this.id, def.expressions[def.hates][0]);
    a.play('Walk', DIR.right);
    this.tweens.addCounter({
      from: a.x,
      to: VIEW.width + 160,
      duration: 1400,
      ease: 'Sine.easeIn',
      onUpdate: (t) => a.setPos(t.getValue() ?? a.x, a.y),
    });
    this.setLeave('hidden');
    setGesturePanelCovered(true);
    this.setMessage({
      title: `${def.name} bỏ chạy rồi!`,
      text: `Bạn ấy sẽ quay lại đồng cỏ sau ${BALANCE.fleeReturnMs / 1000} giây.`,
      actions: [h('button', { class: 'btn good', onclick: () => this.go('Meadow') }, 'Ra đồng cỏ')],
      wide: true,
    });
    this.time.delayedCall(3500, () => this.go('Meadow'));
  }

  private congrats() {
    const box = h('div', { class: 'panel col', style: { width: '520px', alignItems: 'center', gap: '16px', padding: '20px' } },
      h('div', { style: { fontSize: '52px', color: 'var(--p-ui-border)' } }, 'Chúc mừng!'),
      h('div', { class: 'center-text', style: { fontSize: '26px', lineHeight: '1.15' } },
        `Bạn đã thu phục đủ ${POKEMON.length} Pokémon bằng sự kiên nhẫn và những cái vuốt ve. Về nhà chơi với các bạn ấy nhé!`),
      h('div', { class: 'row' }, ...Array.from({ length: POKEMON.length }, () => icon('heart', 18, 16))),
      h('button', { class: 'btn good big', onclick: () => this.go('Home') }, 'Về nhà'));
    mountUI(this, h('div', { class: 'modal-backdrop' }, box));
    starBurst(this, VIEW.width / 2, VIEW.height / 2, FX, 14);
    sfx.caught();
  }

  // ---------------------------------------------------------------------------
  // Giao diện
  // ---------------------------------------------------------------------------

  /** Năm khối giao diện, vị trí lấy từ ENCOUNTER_UI (docs/FIX-ENCOUNTER.md mục 2). */
  private buildHud() {
    const def = this.actor.def;

    // Tên · độ khó, bóng còn lại; thanh tin tưởng có mốc là quả bóng; tính cách
    const trust = scoreBar(228, BALANCE.ballThreshold, 'ball');
    trust.el.title = `Từ ${BALANCE.ballThreshold} được lấy bóng`;
    const trustText = h('span', { class: 'bar-num' });
    const balls = h('div', { class: 'balls', title: 'Bóng còn lại' });
    const chance = h('div', { class: 'trait chance' });
    mountUI(
      this,
      placeRect(
        h('div', { class: 'enc panel enc-status' },
          h('div', { class: 'top' },
            h('span', { class: 'name' }, `${def.name} · `, difficultyTag(def.difficulty)),
            balls),
          h('div', { class: 'bar-row' }, trust.el, trustText),
          chance,
          h('div', { class: 'trait' }, def.personality)),
        ENCOUNTER_UI.status,
      ),
    );

    const leave = h('button', { class: 'btn ghost', onclick: () => this.leave() }, 'Rời đi');
    mountUI(this, placeRect(h('div', { class: 'enc enc-menu' }, muteButton(), leave), ENCOUNTER_UI.menu));

    const p = portrait(this.id, def.idle[0], SCALE.portrait);
    mountUI(this, placeRect(h('div', { class: 'enc panel enc-portrait' }, p.el), ENCOUNTER_UI.portrait));

    const hint = h('div', { class: 'text', role: 'status', 'aria-live': 'polite' });
    const actions = h('div', { class: 'actions' });
    const bottom = mountUI(this, placeRect(h('div', { class: 'enc panel enc-message' }, hint, actions), ENCOUNTER_UI.message));

    this.ui = { portrait: p, trust, trustText, chance, balls, leave, hint, actions, bottom };
    this.renderTrust();
    this.renderBalls();
  }

  private renderTrust() {
    const t = this.trust;
    this.ui.trust.set(t, BALANCE.trustMax);
    this.ui.trustText.textContent = String(t);
    this.ui.trustText.title = `${t}/${BALANCE.trustMax}`;
    this.renderChance();
  }

  /** Dòng "Cơ hội bắt" dưới thanh tin tưởng; ?debug=1 thì thêm phần trăm. */
  private renderChance() {
    if (this.state === 'petting' && !canTakeBall(this.trust)) {
      this.ui.chance.textContent = `Cơ hội bắt: cần tin tưởng ${BALANCE.ballThreshold}`;
      return;
    }
    const c = catchChance(this.trust, this.actor.def.difficulty, this.misses, this.id);
    this.ui.chance.textContent = `Cơ hội bắt: ${chanceWord(c)}${params.debug ? ` ${Math.round(c * 100)}%` : ''}`;
  }

  private renderBalls() {
    this.ui.balls.replaceChildren(
      ...Array.from({ length: BALANCE.ballsPerEncounter }, (_, i) => {
        const img = icon('ball', 24, 24);
        if (i >= this.balls) img.style.opacity = '0.25';
        return img;
      }),
    );
  }

  private go(scene: string) {
    if (!this.input.enabled) return;
    this.input.enabled = false;
    this.cameras.main.fadeOut(220);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start(scene));
  }
}
