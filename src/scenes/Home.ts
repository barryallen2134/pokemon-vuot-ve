import Phaser from 'phaser';
import { BALANCE } from '../config/balance';
import { POKEMON, POKEMON_IDS, expressionFor, getPokemon, type PokemonId } from '../config/pokemon';
import { FURNITURE, ROOM_LAYOUT as R, onFurniture, onRug, rugCenter } from '../config/roomLayout';
import { SCALE } from '../config/view';
import { engine, ensureGestureInput, setGesturePanelCovered, setGesturePanelMode, setGesturePanelVisible } from '../gesture';
import type { GestureLabel } from '../gesture/types';
import { applyFriendship, friendshipDelta, reactionTo } from '../logic/rules';
import { Actor, pickNearest } from '../sprites/actor';
import { reactionEffect } from '../sprites/effects';
import { DIR } from '../sprites/pmd';
import { ROOM_FURNITURE, ROOM_PIXEL } from '../sprites/roomArt';
import { params } from '../state/params';
import { save } from '../state/save';
import { sfx } from '../audio/sfx';
import { h, mountUI } from '../ui/dom';
import { hearts, muteButton, portrait } from '../ui/hud';

const rand = (min: number, max: number) => min + Math.random() * (max - min);

/** Chế độ ?debug=1: có đủ 14 con, phòng đổi trong bộ nhớ, không ghi vào bản lưu. */
let debugRoom: PokemonId[] = POKEMON_IDS.slice(0, BALANCE.home.roomMax);

/** Màn Ở nhà: tối đa 6 con đi lại trong phòng, chọn một con để vuốt ve, đổi con qua Album. */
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
  private countLabel!: HTMLElement;
  private emptyBox!: HTMLElement;
  private albumEl: HTMLElement | null = null;

  constructor() {
    super('Home');
  }

  create() {
    this.actors = [];
    this.nextThink = new Map();
    this.selected = null;
    this.arrived = false;
    this.albumEl = null;
    this.input.enabled = true;

    this.add.image(0, 0, 'room:bg').setOrigin(0).setScale(ROOM_PIXEL).setDepth(-100);
    for (const f of ROOM_FURNITURE) this.add.image(f.x, f.y, f.key).setOrigin(0).setScale(ROOM_PIXEL).setDepth(f.depth);
    this.cameras.main.fadeIn(250);

    this.buildHud();
    for (const id of this.roomIds()) this.addActor(id);
    this.renderCount();

    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (this.albumEl) return;
      const a = this.pick(p.worldX, p.worldY);
      if (a) this.select(a);
    });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      this.input.setDefaultCursor(!this.albumEl && this.pick(p.worldX, p.worldY) ? 'pointer' : 'default');
    });

    void ensureGestureInput();
    setGesturePanelMode('pet');
    setGesturePanelVisible(true);
    engine.setMode('pet');
    engine.onPet = (label) => this.onPet(label);
    engine.onThrow = () => {};
    const kb = this.input.keyboard;
    kb?.on('keydown-ESC', () => this.closeAlbum());
    this.events.once('shutdown', () => {
      engine.onPet = () => {};
      engine.onThrow = () => {};
      engine.setMode('pet');
      setGesturePanelVisible(false);
      kb?.off('keydown-ESC');
      this.input.setDefaultCursor('default');
      for (const a of this.actors) a.destroy();
      this.actors = [];
    });
  }

  // ---------------------------------------------------------------------------
  // Danh sách con trong phòng (bản lưu, hoặc bộ nhớ khi ?debug=1)
  // ---------------------------------------------------------------------------

  private caughtIds(): PokemonId[] {
    return params.debug ? [...POKEMON_IDS] : save.caughtList();
  }

  private roomIds(): PokemonId[] {
    return params.debug ? [...debugRoom] : save.roomList();
  }

  private setRoomIds(ids: PokemonId[]) {
    if (params.debug) debugRoom = ids.slice(0, BALANCE.home.roomMax);
    else save.setRoom(ids);
  }

  private addActor(id: PokemonId, fadeIn = false) {
    const spot = this.randomFreeSpot();
    const a = new Actor(this, id, spot.x, spot.y, SCALE.homeRoom);
    a.blocked = (x, y, fx, fy) => this.blocked(x, y, a) && !this.escaping(x, y, fx, fy, a);
    this.actors.push(a);
    this.nextThink.set(a, this.time.now + rand(300, 2500));
    if (fadeIn) {
      a.setAlpha(0);
      this.tweens.addCounter({ from: 0, to: 1, duration: 400, onUpdate: (t) => a.setAlpha(t.getValue() ?? 1) });
    }
  }

  private removeActor(id: PokemonId) {
    const a = this.actors.find((x) => x.id === id);
    if (!a) return;
    if (this.selected === a) this.release();
    this.actors = this.actors.filter((x) => x !== a);
    this.nextThink.delete(a);
    a.destroy();
  }

  // ---------------------------------------------------------------------------
  // Đi lại trong phòng
  // ---------------------------------------------------------------------------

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
      if (!this.blocked(t.x, t.y, a)) {
        target = t;
        break;
      }
    }
    const done = () => this.nextThink.set(a, this.time.now + rand(1200, 3500));
    this.nextThink.set(a, Infinity);
    a.walkTo(target.x, target.y, { speed: BALANCE.home.walkSpeed, onArrive: done, onBlocked: done });
  }

  /** Ngoài phòng, chân đồ đạc; con không được chọn thì tránh cả thảm. */
  private blocked(x: number, y: number, who: Actor | null): boolean {
    const b = R.bounds;
    if (x < b.left || x > b.right || y < b.top || y > b.bottom) return true;
    if (FURNITURE.some((f) => onFurniture(f, x, y, 14))) return true;
    const isSelected = who !== null && who === this.selected;
    return !isSelected && onRug(x, y, 12);
  }

  /** Bước đi đang thoát ra khỏi vùng cấm (đứng sẵn trong đó) thì vẫn cho đi. */
  private escaping(x: number, y: number, fx: number, fy: number, who: Actor): boolean {
    if (!this.blocked(fx, fy, who)) return false;
    const r = R.rug;
    if (who !== this.selected && onRug(fx, fy, 12) && !FURNITURE.some((f) => onFurniture(f, fx, fy, 14))) {
      // Ra khỏi thảm: bước xa tâm thảm hơn
      return Math.hypot((x - r.x) / r.rx, (y - r.y) / r.ry) > Math.hypot((fx - r.x) / r.rx, (fy - r.y) / r.ry);
    }
    const b = R.bounds;
    const cx = (b.left + b.right) / 2;
    const cy = (b.top + b.bottom) / 2;
    return Math.hypot(x - cx, y - cy) < Math.hypot(fx - cx, fy - cy);
  }

  private randomFreeSpot() {
    const b = R.bounds;
    for (let i = 0; i < 60; i++) {
      const x = rand(b.left + 20, b.right - 20);
      const y = rand(b.top + 12, b.bottom - 12);
      if (!this.blocked(x, y, null) && !this.actors.some((a) => Math.hypot(a.x - x, a.y - y) < 80)) return { x, y };
    }
    return { x: b.left + 40, y: b.bottom - 20 };
  }

  private pick(x: number, y: number): Actor | null {
    return pickNearest(this.actors, (a) => a, x, y);
  }

  /** Con được chọn ra giữa thảm, phóng SCALE.homeSelected. */
  private select(a: Actor) {
    if (this.selected === a) return;
    sfx.click();
    this.release();
    this.selected = a;
    this.arrived = false;
    const c = rugCenter();
    const arrive = () => {
      a.setPos(c.x, c.y);
      a.setScale(SCALE.homeSelected);
      a.idle(DIR.down);
      this.arrived = true;
      this.renderCard();
    };
    a.cancelExpression();
    a.walkTo(c.x, c.y, { speed: BALANCE.home.toRugSpeed, onArrive: arrive, onBlocked: arrive });
    this.renderCard();
  }

  private release() {
    const prev = this.selected;
    if (!prev) return;
    prev.cancelExpression();
    prev.setScale(SCALE.homeRoom);
    prev.idle();
    this.selected = null;
    this.arrived = false;
    // Rời thảm ngay để chỗ giữa thảm trống cho con khác
    const spot = this.randomFreeSpot();
    this.nextThink.set(prev, Infinity);
    prev.walkTo(spot.x, spot.y, {
      speed: BALANCE.home.toRugSpeed,
      onArrive: () => this.nextThink.set(prev, this.time.now + 600),
      onBlocked: () => this.nextThink.set(prev, this.time.now + 600),
    });
    this.renderCard();
  }

  private onPet(label: GestureLabel) {
    const a = this.selected;
    if (!a || !this.arrived || this.albumEl) return;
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
  // Album: 14 ô, cho con vào phòng, phòng đầy thì hỏi đổi với con nào
  // ---------------------------------------------------------------------------

  private openAlbum() {
    if (this.albumEl) return;
    sfx.click();
    // Khung Động tác nằm ngoài lớp #ui và vẽ đè lên trên, nên ẩn đi khi mở Album
    setGesturePanelCovered(true);
    this.albumEl = mountUI(this, h('div', { class: 'modal-backdrop' }));
    this.albumEl.addEventListener('pointerdown', (e) => {
      if (e.target === this.albumEl) this.closeAlbum();
    });
    this.renderAlbum();
  }

  private closeAlbum() {
    if (!this.albumEl) return;
    this.albumEl.remove();
    this.albumEl = null;
    setGesturePanelCovered(false);
  }

  private renderAlbum(swapFor?: PokemonId) {
    const el = this.albumEl;
    if (!el) return;
    const caught = this.caughtIds();
    const room = this.roomIds();
    const max = BALANCE.home.roomMax;
    const close = h('button', { class: 'btn ghost', onclick: () => this.closeAlbum(), title: 'Phím Esc' }, 'Đóng (Esc)');

    if (swapFor) {
      const def = getPokemon(swapFor);
      el.replaceChildren(
        h('div', { class: 'panel col album', style: { width: '780px', alignItems: 'center' } },
          h('div', { style: { fontSize: '30px', color: 'var(--p-ui-border)' } }, `Phòng đã đủ ${max} bạn`),
          h('div', {}, `Cho ai ra Album để ${def.name} vào phòng?`),
          h('div', { class: 'swap-list' },
            ...room.map((id) =>
              h('button', { class: 'btn', onclick: () => this.swap(id, swapFor) },
                portrait(id, getPokemon(id).idle[0], 2).el,
                getPokemon(id).name))),
          h('button', { class: 'btn ghost', onclick: () => this.renderAlbum() }, 'Thôi')),
      );
      return;
    }

    const cells = POKEMON.map((p) => {
      if (!caught.includes(p.id)) {
        return h('div', { class: 'album-cell unknown', title: 'Chưa gặp' }, '?');
      }
      const inRoom = room.includes(p.id);
      return h('div', { class: `album-cell${inRoom ? ' in-room' : ''}` },
        portrait(p.id, p.idle[0], 2).el,
        h('div', {}, p.name),
        hearts(save.friendship(p.id)),
        inRoom
          ? h('div', { class: 'tag' }, 'Trong phòng')
          : h('button', { class: 'btn good', onclick: () => this.putInRoom(p.id), title: `Cho ${p.name} vào phòng` }, 'Vào phòng'));
    });
    el.replaceChildren(
      h('div', { class: 'panel col album' },
        h('div', { class: 'row', style: { justifyContent: 'space-between' } },
          h('div', { style: { fontSize: '30px', color: 'var(--p-ui-border)' } }, `Album · ${caught.length}/${POKEMON.length}`),
          h('div', { class: 'muted' }, `Trong phòng ${room.length}/${max}`),
          close),
        h('div', { class: 'album-grid' }, ...cells)),
    );
    close.focus();
  }

  private putInRoom(id: PokemonId) {
    const room = this.roomIds();
    if (room.includes(id)) return;
    if (room.length >= BALANCE.home.roomMax) {
      this.renderAlbum(id);
      return;
    }
    sfx.click();
    this.setRoomIds([...room, id]);
    this.addActor(id, true);
    this.renderCount();
    this.renderAlbum();
  }

  private swap(out: PokemonId, into: PokemonId) {
    sfx.click();
    const room = this.roomIds().map((id) => (id === out ? into : id));
    this.setRoomIds(room);
    this.removeActor(out);
    this.addActor(into, true);
    this.renderCount();
    this.renderAlbum();
  }

  // ---------------------------------------------------------------------------
  // Giao diện
  // ---------------------------------------------------------------------------

  private buildHud() {
    this.countLabel = h('span', { class: 'muted' });
    mountUI(
      this,
      h('div', { class: 'abs row', style: { left: '12px', top: '10px' } },
        h('div', { class: 'panel', style: { padding: '4px 12px 2px', fontSize: '26px' } }, 'Nhà của bạn ', this.countLabel)),
    );
    mountUI(
      this,
      h('div', { class: 'abs row', style: { right: '12px', top: '10px' } },
        h('button', { class: 'btn', onclick: () => this.openAlbum() }, 'Album'),
        h('button', { class: 'btn good', onclick: () => this.go('Meadow') }, 'Ra đồng cỏ'),
        h('button', { class: 'btn ghost', onclick: () => this.go('Title') }, 'Menu'),
        muteButton()),
    );

    this.emptyBox = mountUI(
      this,
      h('div', { class: 'abs panel col', style: { left: '280px', top: '200px', width: '400px', alignItems: 'center', fontSize: '24px', lineHeight: '1.15' } },
        h('div', { class: 'center-text' }, 'Chưa có Pokémon nào ở nhà.'),
        h('div', { class: 'muted center-text' }, 'Ra đồng cỏ làm quen và thu phục một bạn nhé!'),
        h('button', { class: 'btn good big', onclick: () => this.go('Meadow') }, 'Ra đồng cỏ')),
    );
    mountUI(
      this,
      h('div', { class: 'abs panel muted', style: { left: '12px', bottom: '12px', padding: '4px 10px 2px', fontSize: '20px' } },
        'Bấm vào một bạn để chọn, rồi giữ phím 1–5 để vuốt ve'),
    );

    this.cardPortrait = portrait('eevee', 'Normal', SCALE.portrait);
    this.cardHearts = h('div');
    this.cardScore = h('div', { class: 'muted', style: { fontSize: '20px' } });
    this.cardHint = h('div', { class: 'muted', style: { fontSize: '20px', lineHeight: '1.1' } });
    this.card = mountUI(this, h('div', { class: 'abs panel col', style: { left: '12px', top: '56px', width: '268px', display: 'none' } }));
  }

  private renderCount() {
    const inRoom = this.roomIds().length;
    const caught = this.caughtIds().length;
    this.countLabel.textContent = `· ${inRoom} bạn trong phòng · ${caught}/${POKEMON.length}${params.debug ? ' (debug)' : ''}`;
    this.emptyBox.style.display = caught === 0 ? 'flex' : 'none';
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
    this.closeAlbum();
    this.cameras.main.fadeOut(200);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start(scene));
  }
}
