import Phaser from 'phaser';
import { BALANCE } from '../config/balance';
import { POKEMON_IDS, expressionFor, type PokemonId } from '../config/pokemon';
import { engine, ensureGestureInput, setGesturePanelVisible } from '../gesture';
import type { GestureLabel } from '../gesture/types';
import { applyFriendship, friendshipDelta, reactionTo } from '../logic/rules';
import { Actor, pickNearest } from '../sprites/actor';
import { ART_SCALE, ROOM, roomRugCenter } from '../sprites/backdrops';
import { SCALE } from '../config/view';
import { reactionEffect } from '../sprites/effects';
import { DIR } from '../sprites/pmd';
import { params } from '../state/params';
import { save } from '../state/save';
import { sfx } from '../audio/sfx';
import { h, mountUI } from '../ui/dom';
import { hearts, muteButton, portrait } from '../ui/hud';

const rand = (min: number, max: number) => min + Math.random() * (max - min);

/** Màn Ở nhà: Pokémon đã bắt đi lại trong phòng, chọn một con để vuốt ve. */
export class HomeScene extends Phaser.Scene {
  private actors: Actor[] = [];
  private nextThink = new Map<Actor, number>();
  private selected: Actor | null = null;
  private arrived = false;
  private card!: HTMLElement;
  private cardPortrait!: ReturnType<typeof portrait>;
  private cardHearts!: HTMLElement;
  private cardScore!: HTMLElement;
  private cardHint!: HTMLElement;

  constructor() {
    super('Home');
  }

  create() {
    this.actors = [];
    this.nextThink = new Map();
    this.selected = null;
    this.arrived = false;
    this.input.enabled = true;

    this.add.image(0, 0, 'bg:room').setOrigin(0).setScale(ART_SCALE).setDepth(-100);
    this.cameras.main.fadeIn(250);

    const owned: readonly PokemonId[] = params.debug ? POKEMON_IDS : save.caughtList();
    for (const id of owned) {
      const spot = this.randomFreeSpot();
      const a = new Actor(this, id, spot.x, spot.y, SCALE.homeRoom);
      a.blocked = (x, y, fx, fy) => this.blocked(x, y) && !this.escaping(x, y, fx, fy);
      this.actors.push(a);
      this.nextThink.set(a, this.time.now + rand(300, 2500));
    }

    this.buildHud(owned.length);

    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      const a = this.pick(p.worldX, p.worldY);
      if (a) this.select(a);
    });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      this.input.setDefaultCursor(this.pick(p.worldX, p.worldY) ? 'pointer' : 'default');
    });

    void ensureGestureInput();
    setGesturePanelVisible(true);
    engine.setMode('pet');
    engine.onPet = (label) => this.onPet(label);
    engine.onThrow = () => {};
    this.events.once('shutdown', () => {
      engine.onPet = () => {};
      engine.onThrow = () => {};
      engine.setMode('pet');
      setGesturePanelVisible(false);
      this.input.setDefaultCursor('default');
      for (const a of this.actors) a.destroy();
      this.actors = [];
    });
  }

  update(time: number, delta: number) {
    for (const a of this.actors) {
      a.update(delta);
      if (a === this.selected || a.moving || a.expressing) continue;
      if (time >= (this.nextThink.get(a) ?? 0)) this.think(a, time);
    }
  }

  /** Đi lại ngẫu nhiên, thỉnh thoảng đứng Idle. Snorlax ngủ là chính. */
  private think(a: Actor, time: number) {
    const lazy = a.id === 'snorlax' ? 0.8 : 0.35;
    if (Math.random() < lazy) {
      a.idle();
      this.nextThink.set(a, time + rand(1500, a.id === 'snorlax' ? 8000 : 4000));
      return;
    }
    let target = { x: a.x, y: a.y };
    for (let i = 0; i < 12; i++) {
      const ang = Math.random() * Math.PI * 2;
      const r = rand(40, 140);
      const t = { x: a.x + Math.cos(ang) * r, y: a.y + Math.sin(ang) * r * 0.7 };
      if (!this.blocked(t.x, t.y)) {
        target = t;
        break;
      }
    }
    const done = () => this.nextThink.set(a, this.time.now + rand(1200, 3500));
    this.nextThink.set(a, Infinity);
    a.walkTo(target.x, target.y, { speed: 36, onArrive: done, onBlocked: done });
  }

  private blocked(x: number, y: number): boolean {
    const b = ROOM.bounds;
    if (x < b.left || x > b.right || y < b.top || y > b.bottom) return true;
    const bed = ROOM.bed;
    if (x > bed.x - 16 && x < bed.x + bed.w + 16 && y > bed.y && y < bed.y + bed.h + 12) return true;
    const p = ROOM.plant;
    return Math.hypot(x - p.x, y - p.y) < p.r + 12;
  }

  /** Bước đi đang thoát ra khỏi vùng cấm (đứng sẵn trong đó) thì vẫn cho đi. */
  private escaping(x: number, y: number, fx: number, fy: number): boolean {
    if (!this.blocked(fx, fy)) return false;
    const b = ROOM.bounds;
    const cx = (b.left + b.right) / 2;
    const cy = (b.top + b.bottom) / 2;
    return Math.hypot(x - cx, y - cy) < Math.hypot(fx - cx, fy - cy);
  }

  private randomFreeSpot() {
    const b = ROOM.bounds;
    for (let i = 0; i < 50; i++) {
      const x = rand(b.left + 20, b.right - 20);
      const y = rand(b.top + 12, b.bottom - 12);
      if (!this.blocked(x, y)) return { x, y };
    }
    return roomRugCenter();
  }

  /** Con trên cùng (vẽ sau cùng) dưới con trỏ. */
  private pick(x: number, y: number): Actor | null {
    return pickNearest(this.actors, (a) => a, x, y);
  }

  private select(a: Actor) {
    if (this.selected === a) return;
    sfx.click();
    this.release();
    this.selected = a;
    this.arrived = false;
    const c = roomRugCenter();
    const arrive = () => {
      a.setPos(c.x, c.y);
      a.setScale(SCALE.homeSelected);
      a.idle(DIR.down);
      this.arrived = true;
      this.renderCard();
    };
    a.cancelExpression();
    a.walkTo(c.x, c.y, { speed: 100, onArrive: arrive, onBlocked: arrive });
    this.renderCard();
  }

  private release() {
    const prev = this.selected;
    if (!prev) return;
    prev.cancelExpression();
    prev.setScale(SCALE.homeRoom);
    prev.idle();
    this.nextThink.set(prev, this.time.now + 600);
    this.selected = null;
    this.arrived = false;
    this.renderCard();
  }

  private onPet(label: GestureLabel) {
    const a = this.selected;
    if (!a || !this.arrived) return;
    const reaction = reactionTo(a.def, label);
    const [emotion, anim] = expressionFor(a.def, label);
    this.cardPortrait.set(a.id, emotion);
    a.express(anim, BALANCE.expressionMs, () => {
      if (this.selected === a) this.cardPortrait.set(a.id, a.def.idle[0]);
    });
    save.setFriendship(a.id, applyFriendship(save.friendship(a.id), friendshipDelta(reaction)));
    reactionEffect(this, reaction, a.x, a.headY(), 4);
    sfx[reaction]();
    this.renderCardStats();
  }

  // ---------------------------------------------------------------------------
  // Giao diện
  // ---------------------------------------------------------------------------

  private buildHud(count: number) {
    mountUI(
      this,
      h(
        'div',
        { class: 'abs row', style: { left: '12px', top: '10px' } },
        h('div', { class: 'panel', style: { padding: '4px 12px 2px', fontSize: '26px' } },
          'Nhà của bạn ', h('span', { class: 'muted' }, `· ${count} bạn${params.debug ? ' (debug)' : ''}`)),
      ),
    );
    const toMeadow = h('button', { class: 'btn good', onclick: () => this.go('Meadow') }, 'Ra đồng cỏ');
    mountUI(
      this,
      h(
        'div',
        { class: 'abs row', style: { right: '12px', top: '10px' } },
        toMeadow,
        h('button', { class: 'btn ghost', onclick: () => this.go('Title') }, 'Menu'),
        muteButton(),
      ),
    );

    if (count === 0) {
      mountUI(
        this,
        h(
          'div',
          { class: 'abs panel col', style: { left: '280px', top: '200px', width: '400px', alignItems: 'center', fontSize: '24px', lineHeight: '1.15' } },
          h('div', { class: 'center-text' }, 'Chưa có Pokémon nào ở nhà.'),
          h('div', { class: 'muted center-text' }, 'Ra đồng cỏ làm quen và thu phục một bạn nhé!'),
          h('button', { class: 'btn good big', onclick: () => this.go('Meadow') }, 'Ra đồng cỏ'),
        ),
      );
    } else {
      mountUI(
        this,
        h('div', { class: 'abs panel muted', style: { left: '12px', bottom: '12px', padding: '4px 10px 2px', fontSize: '20px' } },
          'Bấm vào một bạn để chọn, rồi giữ phím 1–5 để vuốt ve'),
      );
    }

    this.cardPortrait = portrait('eevee', 'Normal', SCALE.portrait);
    this.cardHearts = h('div');
    this.cardScore = h('div', { class: 'muted', style: { fontSize: '20px' } });
    this.cardHint = h('div', { class: 'muted', style: { fontSize: '20px', lineHeight: '1.1' } });
    this.card = mountUI(this, h('div', { class: 'abs panel col', style: { left: '12px', top: '48px', width: '268px', display: 'none' } }));
  }

  private renderCard() {
    const a = this.selected;
    if (!a) {
      this.card.style.display = 'none';
      return;
    }
    this.card.style.display = 'flex';
    if (!a.expressing) this.cardPortrait.set(a.id, a.def.idle[0]);
    this.cardHint.textContent = this.arrived
      ? 'Giữ phím 1–5 (hoặc làm động tác trước webcam) để vuốt ve.'
      : `${a.def.name} đang ra giữa thảm...`;
    this.card.replaceChildren(
      this.cardPortrait.el,
      h('div', { class: 'row', style: { justifyContent: 'space-between' } },
        h('span', { style: { fontSize: '30px', color: 'var(--p-ui-border)' } }, a.def.name),
        h('span', { class: 'muted' }, `#${a.def.dex}`)),
      this.cardHearts,
      this.cardScore,
      h('div', { style: { fontSize: '20px' } }, a.def.personality),
      this.cardHint,
      h('button', { class: 'btn ghost', onclick: () => this.release() }, 'Thả ra chơi'),
    );
    this.renderCardStats();
  }

  private renderCardStats() {
    const a = this.selected;
    if (!a) return;
    const f = save.friendship(a.id);
    this.cardHearts.replaceChildren(hearts(f));
    this.cardScore.textContent = `Thân thiết ${f}/100`;
  }

  private go(scene: string) {
    this.input.enabled = false;
    this.cameras.main.fadeOut(200);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start(scene));
  }
}
