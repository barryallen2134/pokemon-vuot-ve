import Phaser from 'phaser';
import { BALANCE } from '../config/balance';
import { DIFFICULTY_NAMES, POKEMON, expressionFor, isPokemonId, type PokemonId } from '../config/pokemon';
import { engine, ensureGestureInput, setGesturePanelVisible } from '../gesture';
import type { GestureLabel } from '../gesture/types';
import { afterMiss, applyTrust, canTakeBall, reactionTo, rollCatch, trustDelta } from '../logic/rules';
import { Actor } from '../sprites/actor';
import { ART_SCALE } from '../sprites/backdrops';
import { SCALE, VIEW, spriteY } from '../config/view';
import { hex } from '../config/palette';
import { reactionEffect, starBurst } from '../sprites/effects';
import { iconKey } from '../sprites/pixelArt';
import { DIR } from '../sprites/pmd';
import { markFled } from '../state/runtime';
import { save } from '../state/save';
import { sfx } from '../audio/sfx';
import { h, mountUI } from '../ui/dom';
import { icon, muteButton, portrait, scoreBar } from '../ui/hud';

type State = 'petting' | 'aiming' | 'throwing' | 'shaking' | 'caught' | 'escaped';

/** Chỗ Pokémon đứng (x, groundY) và chỗ tay cầm bóng. */
const SPOT = { x: VIEW.width / 2, y: 368 };
const HAND = { x: VIEW.width / 2, y: 504 };
/** Cỡ phóng Pokémon (số nguyên). */
const S = SCALE.encounter;
/** Cỡ phóng bóng và hiệu ứng pixel. */
const FX = 4;

/** Màn Làm quen và ném bóng. */
export class EncounterScene extends Phaser.Scene {
  private id: PokemonId = 'eevee';
  private actor!: Actor;
  private state: State = 'petting';
  private trust = 0;
  private balls = 0;
  private ball: Phaser.GameObjects.Image | null = null;
  private bob: Phaser.Tweens.Tween | null = null;

  private ui!: {
    portrait: ReturnType<typeof portrait>;
    trust: ReturnType<typeof scoreBar>;
    trustText: HTMLElement;
    balls: HTMLElement;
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
    this.ball = null;
    this.bob = null;
    this.input.enabled = true;

    this.add.image(0, 0, 'bg:encounter').setOrigin(0).setScale(ART_SCALE).setDepth(-100);
    this.actor = new Actor(this, this.id, SPOT.x, SPOT.y, S);
    this.actor.idle(DIR.down);
    this.actor.setAlpha(0);
    this.tweens.addCounter({ from: 0, to: 1, duration: 400, onUpdate: (t) => this.actor.setAlpha(t.getValue() ?? 1) });
    this.cameras.main.fadeIn(250);

    this.buildHud();
    this.setState('petting');

    void ensureGestureInput();
    setGesturePanelVisible(true);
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
      setGesturePanelVisible(false);
      kb?.off('keydown-B');
      kb?.off('keydown-ESC');
      this.actor.destroy();
    });
  }

  // ---------------------------------------------------------------------------
  // Máy trạng thái
  // ---------------------------------------------------------------------------

  private setState(s: State) {
    this.state = s;
    const name = this.actor.def.name;
    const a = this.ui.actions;
    const hint = this.ui.hint;

    if (s === 'petting') {
      this.hideHandBall();
      const ready = canTakeBall(this.trust);
      hint.textContent = ready
        ? `${name} có vẻ tin bạn rồi! Lấy bóng để thu phục, hoặc vuốt ve thêm cho chắc.`
        : `Thử các động tác (giữ phím 1–5) và xem biểu cảm của ${name}. Lấy bóng được khi tin tưởng từ ${BALANCE.ballThreshold}.`;
      const ballBtn = h('button', { class: `btn good ${ready ? 'glow' : ''}`, onclick: () => this.takeBall(), title: 'Phím B' }, 'Lấy bóng (B)');
      ballBtn.disabled = !ready;
      a.replaceChildren(ballBtn, h('button', { class: 'btn ghost', onclick: () => this.leave() }, 'Rời đi'));
    } else if (s === 'aiming') {
      this.showHandBall();
      hint.replaceChildren(
        h('div', { style: { color: 'var(--p-ui-border)', fontSize: '26px', marginBottom: '4px' } }, 'Nắm tay rồi xòe tay để ném'),
        h('div', { class: 'muted' }, 'Bàn phím: giữ 5 (nắm) rồi nhanh chóng giữ 6 (xòe).'),
      );
      a.replaceChildren(h('button', { class: 'btn ghost', onclick: () => this.backToPetting(), title: 'Phím Esc' }, 'Quay lại vuốt ve (Esc)'));
    } else if (s === 'throwing' || s === 'shaking') {
      hint.textContent = s === 'throwing' ? 'Ném!' : '...';
      a.replaceChildren();
    }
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

  private backToPetting() {
    if (this.state !== 'aiming') return;
    engine.setMode('pet');
    this.setState('petting');
  }

  private leave() {
    if (this.state !== 'petting') return;
    this.go('Meadow');
  }

  // ---------------------------------------------------------------------------
  // Ném bóng
  // ---------------------------------------------------------------------------

  private showHandBall() {
    if (!this.ball) {
      this.ball = this.add.image(HAND.x, HAND.y + 60, iconKey('ball')).setScale(FX).setDepth(9000);
      this.tweens.add({ targets: this.ball, y: HAND.y, duration: 250, ease: 'Back.easeOut' });
    }
    this.bob?.remove();
    this.ball.setPosition(HAND.x, this.ball.y).setAngle(0).setAlpha(1).setScale(FX);
    this.bob = this.tweens.add({ targets: this.ball, y: HAND.y - 6, duration: 450, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', delay: 260 });
  }

  private hideHandBall() {
    this.bob?.remove();
    this.bob = null;
    this.ball?.destroy();
    this.ball = null;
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
    const ctrl = { x: (p0.x + target.x) / 2 - 100, y: 60 };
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
      },
      onComplete: () => this.absorb(),
    });
  }

  /** Con vật lóe sáng rồi thu nhỏ vào bóng, bóng rơi xuống đất. */
  private absorb() {
    const ball = this.ball!;
    const a = this.actor;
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
          y: SPOT.y - 12,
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
    let n = 0;
    const once = () => {
      if (n >= 3) {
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

  private result() {
    const def = this.actor.def;
    if (rollCatch(this.trust, def.difficulty)) this.caught();
    else this.miss();
  }

  private caught() {
    this.state = 'caught';
    const ball = this.ball!;
    sfx.caught();
    starBurst(this, ball.x, ball.y, FX);
    this.tweens.add({ targets: ball, scale: FX * 1.15, duration: 120, yoyo: true });
    save.addCaught(this.id);
    this.ui.portrait.set(this.id, 'Happy');
    this.ui.bottom.style.display = 'none';

    const count = save.caughtCount();
    const def = this.actor.def;
    mountUI(
      this,
      h('div', { class: 'abs panel col', style: { left: '300px', top: '204px', width: '360px', alignItems: 'center', gap: '12px' } },
        h('div', { style: { fontSize: '36px', color: 'var(--p-ui-border)' } }, `Đã thu phục ${def.name}!`),
        h('div', { class: 'muted' }, `${def.name} đã về nhà bạn. (${count}/${POKEMON.length})`),
        h('div', { class: 'row' },
          h('button', { class: 'btn good big', onclick: () => this.go('Home') }, 'Về nhà'),
          h('button', { class: 'btn ghost big', onclick: () => this.go('Meadow') }, 'Ra đồng cỏ'))),
    );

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
    this.tweens.add({ targets: ball, alpha: 0, scale: FX * 1.6, duration: 250, onComplete: () => this.hideHandBall() });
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

    const res = afterMiss(this.trust, this.balls);
    this.trust = res.trust;
    this.renderTrust();
    if (res.next === 'escaped') {
      this.state = 'escaped';
      this.ui.hint.textContent = this.balls <= 0 ? 'Hết bóng rồi...' : '';
      this.time.delayedCall(800, () => this.escape());
      return;
    }
    this.time.delayedCall(450, () => {
      engine.setMode(res.next === 'aiming' ? 'throw' : 'pet');
      this.setState(res.next);
      this.ui.hint.prepend(h('div', { style: { color: 'var(--p-ui-text)', marginBottom: '4px' } }, `Trượt rồi! ${this.actor.def.name} thoát ra khỏi bóng.`));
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
    this.ui.hint.textContent = `${def.name} đã bỏ chạy! Nó sẽ quay lại đồng cỏ sau ${BALANCE.fleeReturnMs / 1000} giây.`;
    this.ui.actions.replaceChildren(h('button', { class: 'btn good', onclick: () => this.go('Meadow') }, 'Ra đồng cỏ'));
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

  private buildHud() {
    const def = this.actor.def;
    const p = portrait(this.id, def.idle[0], SCALE.portrait);
    mountUI(
      this,
      h('div', { class: 'abs panel row', style: { left: '12px', top: '12px', alignItems: 'flex-start', gap: '12px' } },
        p.el,
        h('div', { class: 'col', style: { gap: '6px', width: '172px' } },
          h('div', { style: { fontSize: '32px', color: 'var(--p-ui-border)' } }, def.name),
          h('div', { class: 'muted' }, `#${def.dex} · ${DIFFICULTY_NAMES[def.difficulty]}`),
          h('div', { style: { fontSize: '20px', lineHeight: '1.1' } }, def.personality))),
    );

    const trust = scoreBar(300, BALANCE.ballThreshold);
    const trustText = h('span', { style: { color: 'var(--p-ui-border)' } });
    const balls = h('div', { class: 'row', style: { gap: '6px' } });
    mountUI(
      this,
      h('div', { class: 'abs panel col', style: { right: '12px', top: '12px', width: '328px', gap: '8px' } },
        h('div', { class: 'row', style: { justifyContent: 'space-between' } }, h('span', {}, 'Tin tưởng'), trustText),
        trust.el,
        h('div', { class: 'row', style: { justifyContent: 'space-between' } },
          h('div', { class: 'row', style: { gap: '8px' } }, h('span', { class: 'muted' }, 'Bóng'), balls),
          muteButton())),
    );

    const hint = h('div', { style: { fontSize: '22px', lineHeight: '1.15', minHeight: '48px' } });
    const actions = h('div', { class: 'row' });
    const bottom = mountUI(
      this,
      h('div', { class: 'abs panel col', style: { left: '12px', bottom: '12px', width: '428px', gap: '10px' } }, hint, actions),
    );

    this.ui = { portrait: p, trust, trustText, balls, hint, actions, bottom };
    this.renderTrust();
    this.renderBalls();
  }

  private renderTrust() {
    const t = this.trust;
    this.ui.trust.set(t, BALANCE.trustMax);
    this.ui.trustText.textContent = `${t}/${BALANCE.trustMax}`;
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
