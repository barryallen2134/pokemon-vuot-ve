import Phaser from 'phaser';
import { BALANCE } from '../config/balance';
import { MEADOW_LAYOUT as L, inPond, onBlock, type Point } from '../config/meadowLayout';
import { DIFFICULTY_NAMES, POKEMON, type PokemonId } from '../config/pokemon';
import { VIEW, WORLD, depthScale } from '../config/view';
import { SHADOW_ALPHA } from '../config/palette';
import { BEHAVIORS, wander, type Behavior, type MeadowWorld, type Wild } from '../behaviors';
import { Actor, pickNearest } from '../sprites/actor';
import { BUSH_BASE, BUSH_H, FRONT_GRASS_H, GROUND_TOP, TREE_BASE, TREE_H, WORLD_PIXEL } from '../sprites/meadowArt';
import { iconKey } from '../sprites/pixelArt';
import { DIR } from '../sprites/pmd';
import { isAway, meadowView, secondsUntilBack } from '../state/runtime';
import { save } from '../state/save';
import { sfx } from '../audio/sfx';
import { h, mountUI, toast } from '../ui/dom';
import { muteButton } from '../ui/hud';

const rand = (min: number, max: number) => min + Math.random() * (max - min);
const MAX_SCROLL = WORLD.width - VIEW.width;

interface Drag {
  startX: number;
  startY: number;
  scrollX: number;
  dragging: boolean;
}

/** Màn Đồng cỏ: thế giới rộng gấp đôi màn hình, cuộn ngang; các con đi lại theo tính cách. */
export class MeadowScene extends Phaser.Scene {
  private wilds: Wild[] = [];
  private world!: MeadowWorld;
  private nameTag!: HTMLElement;
  private awayInfo!: HTMLElement;
  private edgeLeft!: HTMLButtonElement;
  private edgeRight!: HTMLButtonElement;
  private hoveredWild: Wild | null = null;
  private hoverSince = 0;
  private locked = false;
  private drag: Drag | null = null;
  private pointerWorld: Point | null = null;
  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
  private lastEdge = '';
  private lastAwayText = '';
  private clouds?: Phaser.GameObjects.TileSprite;

  constructor() {
    super('Meadow');
  }

  create() {
    this.wilds = [];
    this.hoveredWild = null;
    this.locked = false;
    this.drag = null;
    this.pointerWorld = null;
    this.lastEdge = '';
    this.lastAwayText = '';
    this.input.enabled = true;

    const cam = this.cameras.main;
    cam.setBounds(0, 0, WORLD.width, VIEW.height);
    cam.setScroll(Phaser.Math.Clamp(meadowView.scrollX ?? 0, 0, MAX_SCROLL), 0);
    cam.fadeIn(250);

    this.buildWorld();
    this.world = this.makeWorld();
    for (const p of POKEMON) {
      if (!save.isCaught(p.id) && !isAway(p.id)) this.spawn(p.id, false);
    }
    this.buildHud();

    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.onDown(p));
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => this.onMove(p));
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => this.onUp(p, true));
    this.input.on('pointerupoutside', (p: Phaser.Input.Pointer) => this.onUp(p, false));
    this.input.on('gameout', () => {
      this.pointerWorld = null;
      this.setHover(null);
    });
    this.cursors = this.input.keyboard?.createCursorKeys();

    // Lúc 'shutdown' camera đã bị gỡ, nên vị trí cuộn được lưu trong update()
    this.events.once('shutdown', () => {
      this.input.setDefaultCursor('default');
      for (const w of this.wilds) w.actor.destroy();
      this.wilds = [];
    });
  }

  // ---------------------------------------------------------------------------
  // Dựng cảnh
  // ---------------------------------------------------------------------------

  /** Các lớp nền xa gần (docs/UPGRADE.md mục 4): lớp xa trôi chậm, lớp gần trôi nhanh. */
  private buildWorld() {
    const G = WORLD_PIXEL;
    const pf = L.parallax;
    const layer = (key: string, y: number, s: number, depth: number) =>
      this.add.image(0, y, key).setOrigin(0).setScale(G).setScrollFactor(s, 0).setDepth(depth);
    layer('meadow:sky', 0, pf.sky, -140);
    const cloudTex = this.textures.get('meadow:clouds').getSourceImage();
    this.clouds = this.add
      .tileSprite(0, 8, cloudTex.width, cloudTex.height, 'meadow:clouds')
      .setOrigin(0).setScale(G).setScrollFactor(pf.clouds, 0).setDepth(-135);
    layer('meadow:mountains', 0, pf.mountains, -130);
    layer('meadow:hills', 0, pf.hills, -120);
    layer('meadow:ground', GROUND_TOP, pf.ground, -100);
    // Cỏ sát màn hình: trên cùng, chỉ trang trí, không nhận chuột
    layer('meadow:front', VIEW.height - FRONT_GRASS_H, pf.front, 10000);

    // Cây và bụi: to nhỏ theo xa gần, che nhau theo groundY, bóng đổ về phải dưới
    const dropShadow = (x: number, y: number, s: number, w: number) =>
      this.add.image(x + 4 * s, y + s, 'obj:shadow').setDisplaySize(w * s, 6 * s).setAlpha(SHADOW_ALPHA).setDepth(-50);
    for (const t of L.trees) {
      const s = depthScale(t.y);
      dropShadow(t.x, t.y, s, 26);
      this.add.image(t.x, t.y, `obj:tree${t.v}`).setOrigin(0.5, TREE_BASE / TREE_H).setScale(s).setDepth(t.y);
    }
    for (const b of L.bushes) {
      const s = depthScale(b.y);
      dropShadow(b.x, b.y, s, 26);
      this.add.image(b.x, b.y, 'obj:bush').setOrigin(0.5, BUSH_BASE / BUSH_H).setScale(s).setDepth(b.y);
    }
    // Vệt sáng nhấp nháy chậm trên mặt ao
    const p = L.pond;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.4;
      const gx = Math.round((p.x + Math.cos(a) * p.rx * 0.55) / G) * G;
      const gy = Math.round((p.y + 8 + Math.sin(a) * p.ry * 0.45) / G) * G;
      const glint = this.add.image(gx, gy, 'fx:glint').setScale(G).setDepth(-90).setAlpha(0);
      this.tweens.add({ targets: glint, alpha: 0.9, duration: 1800 + i * 260, yoyo: true, repeat: -1, delay: i * 700, ease: 'Sine.easeInOut' });
    }
    // Điểm lấp lánh của Meowth
    for (const [i, s] of L.sparkles.entries()) {
      const star = this.add.image(s.x, s.y - 6, iconKey('star')).setScale(depthScale(s.y) - 1).setDepth(s.y - 1).setAlpha(0.3);
      this.tweens.add({ targets: star, alpha: 1, duration: 700, yoyo: true, repeat: -1, delay: i * 230, ease: 'Sine.easeInOut' });
    }
  }

  private makeWorld(): MeadowWorld {
    return {
      scene: this,
      blocked: (x, y, who, fx, fy) => this.blocked(x, y, who, fx, fy),
      randomNear: (a, minR, maxR) => this.randomNear(a, minR, maxR),
      randomFreeSpot: (who) => this.randomFreeSpot(who),
      others: (self) => this.wilds.filter((w) => w !== self && w.actor.sprite.visible && w.actor.sprite.alpha > 0.3),
      pointer: () => (this.drag?.dragging ? null : this.pointerWorld),
      hovered: () => ({ wild: this.hoveredWild, since: this.hoverSince }),
      clearHover: () => this.setHover(null),
      bubble: (a, text) => this.bubble(a, text),
    };
  }

  // ---------------------------------------------------------------------------
  // Sinh ra và di chuyển
  // ---------------------------------------------------------------------------

  private behaviorOf(w: Wild): Behavior {
    return BEHAVIORS[w.actor.def.meadow] ?? wander;
  }

  private spawn(id: PokemonId, fadeIn: boolean) {
    const p = L.spawn[id];
    const actor = new Actor(this, id, p.x, p.y, depthScale(p.y));
    actor.blocked = (x, y, fx, fy) => this.blocked(x, y, id, fx, fy);
    const w: Wild = { actor, state: 'idle', next: this.time.now + rand(300, 1500), mem: {} };
    this.behaviorOf(w).init?.(w, this.world);
    actor.setScale(depthScale(actor.y));
    this.wilds.push(w);
    if (fadeIn) {
      actor.setAlpha(0);
      this.tweens.addCounter({ from: 0, to: 1, duration: 600, onUpdate: (t) => actor.setAlpha(t.getValue() ?? 1) });
    }
  }

  private snorlax(): Actor | null {
    return this.wilds.find((w) => w.actor.id === 'snorlax')?.actor ?? null;
  }

  /**
   * Chỉ đi trong khoảng minGroundY–maxGroundY, tránh cây, ao, bậc đất; Eevee được nấp sau bụi;
   * ai cũng phải vòng qua Snorlax. Có (fromX, fromY) thì chỉ chặn khi bước đi lún sâu hơn vào
   * vật cản, nhờ vậy con nào lỡ nằm trong vùng chắn vẫn đi ra được.
   */
  private blocked(x: number, y: number, who: PokemonId, fromX?: number, fromY?: number): boolean {
    const hasFrom = fromX !== undefined && fromY !== undefined;
    const b = L.bounds;
    const outside = (px: number, py: number) => Math.max(b.left - px, px - b.right, b.top - py, py - b.bottom, 0);
    if (outside(x, y) > 0 && (!hasFrom || outside(x, y) >= outside(fromX, fromY))) return true;
    const hits = (ox: number, oy: number, r: number, sy = 1) => {
      const d = Math.hypot(x - ox, (y - oy) * sy);
      if (d >= r) return false;
      return !hasFrom || d <= Math.hypot(fromX - ox, (fromY - oy) * sy);
    };
    for (const t of L.trees) if (hits(t.x, t.y, 8 * depthScale(t.y), 1.6)) return true;
    if (who !== 'eevee') for (const o of L.bushes) if (hits(o.x, o.y - 6, 11 * depthScale(o.y), 1.6)) return true;
    if (who !== 'mew') {
      if (inPond(x, y, 18) && (!hasFrom || !inPond(fromX, fromY, 18) || pondDepth(x, y) >= pondDepth(fromX, fromY))) return true;
      if (onBlock(x, y, 10) && (!hasFrom || !onBlock(fromX, fromY, 10))) return true;
    }
    const s = this.snorlax();
    if (s && who !== 'snorlax' && hits(s.x, s.y, 14 * s.scale, 1.4)) return true;
    return false;
  }

  private randomFreeSpot(who: PokemonId): Point {
    const b = L.bounds;
    for (let i = 0; i < 80; i++) {
      const x = rand(b.left + 32, b.right - 32);
      const y = rand(b.top + 10, b.bottom - 10);
      if (!this.blocked(x, y, who) && !this.blocked(x, y - 20, who)) return { x, y };
    }
    return { x: WORLD.width / 2, y: 440 };
  }

  private randomNear(a: Actor, minR: number, maxR: number): Point | null {
    for (let i = 0; i < 16; i++) {
      const ang = Math.random() * Math.PI * 2;
      const r = rand(minR, maxR);
      const t = { x: a.x + Math.cos(ang) * r, y: a.y + Math.sin(ang) * r * 0.6 };
      if (!this.blocked(t.x, t.y, a.id)) return t;
    }
    return null;
  }

  update(time: number, delta: number) {
    // Con bỏ chạy quay lại sau 20 giây
    for (const p of POKEMON) {
      if (save.isCaught(p.id) || isAway(p.id)) continue;
      if (!this.wilds.some((w) => w.actor.id === p.id)) {
        this.spawn(p.id, true);
        toast(`${p.name} đã quay lại đồng cỏ`);
      }
    }
    this.renderAway();

    if (this.clouds) this.clouds.tilePositionX += (L.cloudDriftPx * delta) / 1000 / WORLD_PIXEL;

    // Phím mũi tên cuộn camera
    if (!this.locked && this.cursors) {
      const dir = (this.cursors.right.isDown ? 1 : 0) - (this.cursors.left.isDown ? 1 : 0);
      if (dir) this.scrollTo(this.cameras.main.scrollX + (dir * BALANCE.meadow.scrollKeySpeed * delta) / 1000);
    }

    for (const w of this.wilds) {
      w.actor.update(delta);
      if (!this.locked) this.behaviorOf(w).update(w, this.world, time, delta);
      w.actor.setScale(depthScale(w.actor.y, w.actor.scale));
    }
    this.renderEdges();
    meadowView.scrollX = this.cameras.main.scrollX;
  }

  // ---------------------------------------------------------------------------
  // Chuột và ngón tay: kéo quá 8 px là cuộn, dưới 8 px là bấm chọn
  // ---------------------------------------------------------------------------

  private toWorld(p: Phaser.Input.Pointer): Point {
    const v = this.cameras.main.getWorldPoint(p.x, p.y);
    return { x: v.x, y: v.y };
  }

  private onDown(p: Phaser.Input.Pointer) {
    if (this.locked) return;
    this.drag = { startX: p.x, startY: p.y, scrollX: this.cameras.main.scrollX, dragging: false };
  }

  private onMove(p: Phaser.Input.Pointer) {
    if (this.locked) return;
    const d = this.drag;
    if (d && p.isDown) {
      const dx = p.x - d.startX;
      const dy = p.y - d.startY;
      if (!d.dragging && Math.hypot(dx, dy) > BALANCE.meadow.dragThresholdPx) {
        d.dragging = true;
        this.setHover(null);
        this.input.setDefaultCursor('grabbing');
      }
      if (d.dragging) {
        this.scrollTo(d.scrollX - dx);
        return;
      }
    }
    this.pointerWorld = this.toWorld(p);
    this.onHover(this.pointerWorld);
  }

  private onUp(p: Phaser.Input.Pointer, inside: boolean) {
    const d = this.drag;
    this.drag = null;
    if (this.locked || !d) return;
    if (d.dragging) {
      this.input.setDefaultCursor('default');
      if (inside) this.onHover(this.toWorld(p));
      return;
    }
    if (inside) this.onClick(this.toWorld(p));
  }

  private scrollTo(x: number) {
    this.cameras.main.setScroll(Phaser.Math.Clamp(x, 0, MAX_SCROLL), 0);
  }

  private scrollBy(dx: number) {
    const cam = this.cameras.main;
    const target = Phaser.Math.Clamp(cam.scrollX + dx, 0, MAX_SCROLL);
    this.tweens.add({ targets: cam, scrollX: target, duration: 350, ease: 'Sine.easeInOut' });
  }

  private pick(at: Point): Wild | null {
    const pickable = this.wilds.filter((w) => this.behaviorOf(w).pickable?.(w) ?? true);
    return pickNearest(pickable, (w) => w.actor, at.x, at.y);
  }

  private setHover(w: Wild | null) {
    if (w !== this.hoveredWild) {
      this.hoveredWild = w;
      this.hoverSince = this.time.now;
    }
    if (!this.drag?.dragging) this.input.setDefaultCursor(w ? 'pointer' : 'default');
    if (!w) {
      this.nameTag.style.display = 'none';
      return;
    }
    const d = w.actor.def;
    this.nameTag.style.display = 'block';
    this.placeTag(this.nameTag, w.actor, 6);
    this.nameTag.textContent = `${d.name} · ${DIFFICULTY_NAMES[d.difficulty]}`;
  }

  private onHover(at: Point) {
    if (this.locked) return;
    this.setHover(this.pick(at));
  }

  private onClick(at: Point) {
    const w = this.pick(at);
    if (!w) return;
    this.locked = true;
    this.nameTag.style.display = 'none';
    sfx.click();
    const a = w.actor;
    a.stop(false);
    const beh = this.behaviorOf(w);
    let wait = 300;
    if (beh.onPicked) wait = beh.onPicked(w, this.world);
    if (a.def.meadow !== 'slow') {
      if (a.def.meadow !== 'sleep' && a.def.meadow !== 'fly') a.idle(DIR.down);
      this.bubble(a, '!');
    }
    this.time.delayedCall(wait, () => this.startEncounter(a.id));
  }

  private startEncounter(id: PokemonId) {
    this.input.enabled = false;
    this.cameras.main.fadeOut(250);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Encounter', { id }));
  }

  /** Đặt một nhãn HTML trên đầu con vật (đổi tọa độ thế giới sang màn hình). */
  private placeTag(el: HTMLElement, a: Actor, gap: number) {
    el.style.left = `${Math.round(a.x - this.cameras.main.scrollX)}px`;
    el.style.top = `${Math.round(a.headY() - gap)}px`;
  }

  private bubble(a: Actor, text: string) {
    const el = mountUI(this, h('div', { class: 'name-tag', style: { fontSize: '26px', color: 'var(--p-ui-border)' } }, text));
    this.placeTag(el, a, this.nameTag.style.display === 'block' ? 40 : 6);
    this.time.delayedCall(900, () => el.remove());
  }

  // ---------------------------------------------------------------------------
  // Giao diện
  // ---------------------------------------------------------------------------

  private buildHud() {
    const count = save.caughtCount();
    mountUI(
      this,
      h('div', { class: 'abs row', style: { left: '12px', top: '10px' } },
        h('div', { class: 'panel', style: { padding: '4px 12px 2px', fontSize: '26px' } },
          `Đã thu phục ${count}/${POKEMON.length}`)),
    );
    mountUI(
      this,
      h('div', { class: 'abs row', style: { right: '12px', top: '10px' } },
        h('button', { class: 'btn good', onclick: () => this.go('Home') }, 'Về nhà'),
        h('button', { class: 'btn ghost', onclick: () => this.go('Title') }, 'Menu'),
        muteButton()),
    );
    this.awayInfo = mountUI(this, h('div', { class: 'abs panel muted', style: { left: '12px', top: '52px', padding: '4px 10px 2px', fontSize: '20px', display: 'none' } }));

    // Nút cuộn ở hai mép, kèm số Pokémon chưa bắt ở phía đó
    this.edgeLeft = mountUI(this, h('button', { class: 'btn edge-btn', style: { left: '8px' }, title: 'Cuộn sang trái (phím ←)', onclick: () => this.scrollBy(-BALANCE.meadow.scrollButtonStep) }));
    this.edgeRight = mountUI(this, h('button', { class: 'btn edge-btn', style: { right: '8px' }, title: 'Cuộn sang phải (phím →)', onclick: () => this.scrollBy(BALANCE.meadow.scrollButtonStep) }));

    if (count >= POKEMON.length) {
      mountUI(
        this,
        h('div', { class: 'abs panel col', style: { left: '260px', top: '208px', width: '440px', alignItems: 'center', fontSize: '24px' } },
          h('div', { class: 'center-text' }, `Đồng cỏ vắng tanh: bạn đã thu phục cả ${POKEMON.length} Pokémon!`),
          h('button', { class: 'btn good big', onclick: () => this.go('Home') }, 'Về nhà')),
      );
    } else {
      mountUI(
        this,
        h('div', { class: 'abs panel muted', style: { left: '12px', bottom: '12px', padding: '4px 10px 2px', fontSize: '20px' } },
          'Kéo hoặc dùng phím ← → để đi tiếp, bấm vào một Pokémon để làm quen'),
      );
    }
    this.nameTag = mountUI(this, h('div', { class: 'name-tag', style: { display: 'none' } }));
    this.renderEdges();
  }

  /** Mũi tên ở mép: số con chưa bắt nằm ngoài màn hình về phía đó. */
  private renderEdges() {
    const x0 = this.cameras.main.scrollX;
    let left = 0;
    let right = 0;
    for (const w of this.wilds) {
      if (!w.actor.sprite.visible) continue;
      if (w.actor.x < x0 - 10) left++;
      else if (w.actor.x > x0 + VIEW.width + 10) right++;
    }
    const atStart = x0 <= 0.5;
    const atEnd = x0 >= MAX_SCROLL - 0.5;
    const key = `${left}|${right}|${atStart}|${atEnd}`;
    if (key === this.lastEdge) return;
    this.lastEdge = key;
    const render = (btn: HTMLButtonElement, arrow: string, n: number, disabled: boolean, before: boolean) => {
      btn.disabled = disabled;
      btn.classList.toggle('has-wild', n > 0);
      btn.textContent = n > 0 ? (before ? `${arrow} ${n}` : `${n} ${arrow}`) : arrow;
      btn.setAttribute('aria-label', n > 0 ? `Còn ${n} Pokémon chưa bắt ở phía này` : 'Cuộn');
    };
    render(this.edgeLeft, '◀', left, atStart, true);
    render(this.edgeRight, '▶', right, atEnd, false);
  }

  private renderAway() {
    const away = POKEMON.filter((p) => !save.isCaught(p.id) && isAway(p.id));
    const text = away.map((p) => `${p.name} (${secondsUntilBack(p.id)}s)`).join(', ');
    if (text === this.lastAwayText) return;
    this.lastAwayText = text;
    this.awayInfo.style.display = text ? 'block' : 'none';
    this.awayInfo.textContent = `Đang trốn: ${text}`;
  }

  private go(scene: string) {
    this.locked = true;
    this.input.enabled = false;
    this.cameras.main.fadeOut(200);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start(scene));
  }
}

/** Độ sâu tương đối trong ao (lớn hơn là gần tâm hơn): bước ra xa tâm thì cho đi. */
function pondDepth(x: number, y: number): number {
  const p = L.pond;
  return -(((x - p.x) / p.rx) ** 2 + ((y - p.y) / p.ry) ** 2);
}
