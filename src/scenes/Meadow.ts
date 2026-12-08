import Phaser from 'phaser';
import { BALANCE } from '../config/balance';
import { DIFFICULTY_NAMES, POKEMON, getPokemon, type PokemonId } from '../config/pokemon';
import { Actor, pickNearest } from '../sprites/actor';
import { ART_SCALE, MEADOW, meadowObstacles, type Obstacle } from '../sprites/backdrops';
import { VIEW, depthScale } from '../config/view';
import { DIR, dirFromVector } from '../sprites/pmd';
import { isAway, secondsUntilBack } from '../state/runtime';
import { save } from '../state/save';
import { sfx } from '../audio/sfx';
import { h, mountUI, toast } from '../ui/dom';
import { muteButton } from '../ui/hud';

const rand = (min: number, max: number) => min + Math.random() * (max - min);
const pickOne = <T,>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)];

interface Wild {
  actor: Actor;
  state: string;
  /** Mốc thời gian (ms) cho lần đổi trạng thái tiếp theo. */
  next: number;
  bush?: number;
  patrol?: { a: { x: number; y: number }; b: { x: number; y: number }; toB: boolean };
  home?: { x: number; y: number };
}

/** Màn Đồng cỏ: các con hoang dã đi lại theo tính cách, bấm vào để làm quen. */
export class MeadowScene extends Phaser.Scene {
  private wilds: Wild[] = [];
  private trees: Obstacle[] = [];
  private bushes: Obstacle[] = [];
  private nameTag!: HTMLElement;
  private awayInfo!: HTMLElement;
  private hovered: Wild | null = null;
  private hoverSince = 0;
  private locked = false;

  constructor() {
    super('Meadow');
  }

  create() {
    this.wilds = [];
    this.hovered = null;
    this.locked = false;
    this.input.enabled = true;

    this.add.image(0, 0, 'bg:meadow').setOrigin(0).setScale(ART_SCALE).setDepth(-100);
    for (const t of MEADOW.trees) this.add.image(t.x, t.y, `obj:tree${t.v}`).setOrigin(0.5, 47 / 50).setScale(ART_SCALE).setDepth(t.y);
    for (const b of MEADOW.bushes) this.add.image(b.x, b.y, 'obj:bush').setOrigin(0.5, 17 / 20).setScale(ART_SCALE).setDepth(b.y);
    const obs = meadowObstacles();
    this.trees = obs.slice(0, MEADOW.trees.length);
    this.bushes = obs.slice(MEADOW.trees.length);
    this.cameras.main.fadeIn(250);

    for (const p of POKEMON) {
      if (!save.isCaught(p.id) && !isAway(p.id)) this.spawn(p.id, false);
    }

    this.buildHud();

    this.input.on('pointermove', (p: Phaser.Input.Pointer) => this.onHover(p.worldX, p.worldY));
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.onClick(p.worldX, p.worldY));
    this.input.on('gameout', () => this.onHover(-100, -100));

    this.events.once('shutdown', () => {
      this.input.setDefaultCursor('default');
      for (const w of this.wilds) w.actor.destroy();
      this.wilds = [];
    });
  }

  // ---------------------------------------------------------------------------
  // Sinh ra và di chuyển
  // ---------------------------------------------------------------------------

  private spawn(id: PokemonId, fadeIn: boolean) {
    const def = getPokemon(id);
    let pos = { x: VIEW.width / 2, y: 400 };
    const w: Partial<Wild> = { state: 'idle', next: this.time.now + rand(300, 1500) };
    switch (def.meadow) {
      case 'hide': {
        w.bush = 0;
        const b = MEADOW.bushes[0];
        pos = { x: b.x, y: b.y - 10 };
        w.state = 'hidden';
        break;
      }
      case 'slow':
        pos = { x: 808, y: 356 };
        break;
      case 'bounce':
        pos = { x: 372, y: 428 };
        w.home = pos;
        break;
      case 'dash':
        pos = { x: 600, y: 392 };
        break;
      case 'patrol':
        pos = { x: 320, y: 236 };
        w.patrol = { a: { x: 320, y: 236 }, b: { x: 584, y: 236 }, toB: true };
        break;
      case 'sleep':
        pos = { x: VIEW.width / 2, y: Math.round(MEADOW.pathY(VIEW.width / 2)) + 4 };
        break;
      case 'phase':
        pos = this.randomFreeSpot(id);
        w.state = 'visible';
        w.next = this.time.now + BALANCE.meadow.gengarVisibleMs;
        break;
    }
    const actor = new Actor(this, id, pos.x, pos.y, depthScale(pos.y));
    actor.blocked = (x, y, fx, fy) => this.blocked(x, y, id, fx, fy);
    if (def.meadow === 'dash') actor.sprite.anims.timeScale = 1.8;
    if (def.meadow === 'bounce') actor.play('Hop', DIR.down);
    const wild = { ...w, actor } as Wild;
    this.wilds.push(wild);
    if (fadeIn) {
      actor.setAlpha(0);
      this.tweens.addCounter({ from: 0, to: 1, duration: 600, onUpdate: (t) => actor.setAlpha(t.getValue() ?? 1) });
    }
  }

  private snorlax(): Actor | null {
    return this.wilds.find((w) => w.actor.id === 'snorlax')?.actor ?? null;
  }

  /**
   * Không ra ngoài biên, không xuyên cây; Eevee được nấp sau bụi; ai cũng phải vòng qua Snorlax.
   * Có (fromX, fromY) thì chỉ chặn khi bước đi làm con vật lún sâu hơn vào vật cản,
   * nhờ vậy con nào lỡ nằm trong vùng chắn (ví dụ Snorlax quay lại đúng chỗ nó đứng) vẫn đi ra được.
   */
  private blocked(x: number, y: number, who: PokemonId, fromX?: number, fromY?: number): boolean {
    const hasFrom = fromX !== undefined && fromY !== undefined;
    const b = MEADOW.bounds;
    const outside = (px: number, py: number) =>
      Math.max(b.left - px, px - b.right, b.top - py, py - b.bottom, 0);
    if (outside(x, y) > 0 && (!hasFrom || outside(x, y) >= outside(fromX, fromY))) return true;
    const hits = (ox: number, oy: number, r: number, sy = 1) => {
      const d = Math.hypot(x - ox, (y - oy) * sy);
      if (d >= r) return false;
      return !hasFrom || d <= Math.hypot(fromX - ox, (fromY - oy) * sy);
    };
    for (const o of this.trees) if (hits(o.x, o.y, o.r)) return true;
    if (who !== 'eevee') for (const o of this.bushes) if (hits(o.x, o.y, o.r)) return true;
    const s = this.snorlax();
    if (s && who !== 'snorlax' && hits(s.x, s.y, 48, 1.4)) return true;
    return false;
  }

  private randomFreeSpot(who: PokemonId) {
    const b = MEADOW.bounds;
    for (let i = 0; i < 60; i++) {
      const x = rand(b.left + 32, b.right - 32);
      const y = rand(b.top + 32, b.bottom - 20);
      if (!this.blocked(x, y, who) && !this.blocked(x, y - 20, who)) return { x, y };
    }
    return { x: VIEW.width / 2, y: 440 };
  }

  private randomNear(a: Actor, minR: number, maxR: number) {
    for (let i = 0; i < 16; i++) {
      const ang = Math.random() * Math.PI * 2;
      const r = rand(minR, maxR);
      const t = { x: a.x + Math.cos(ang) * r, y: a.y + Math.sin(ang) * r * 0.75 };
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

    for (const w of this.wilds) {
      w.actor.update(delta);
      w.actor.setScale(depthScale(w.actor.y, w.actor.scale));
      this.think(w, time);
    }

    // Psyduck phản ứng trễ 1 giây khi rê chuột vào
    const hv = this.hovered;
    if (hv && hv.actor.def.meadow === 'slow' && hv.state !== 'noticed' && time - this.hoverSince >= BALANCE.meadow.psyduckDelayMs) {
      hv.state = 'noticed';
      const p = this.input.activePointer;
      hv.actor.play('Idle', dirFromVector(p.worldX - hv.actor.x, p.worldY - hv.actor.y));
      this.bubble(hv.actor, '?');
    }
  }

  private think(w: Wild, time: number) {
    const a = w.actor;
    const def = a.def;
    switch (def.meadow) {
      case 'dash': {
        // Chạy nhanh, đổi hướng liên tục
        if (time < w.next && a.moving) return;
        if (time < w.next && !a.moving && w.state === 'pause') return;
        if (Math.random() < 0.15) {
          a.stop();
          w.state = 'pause';
          w.next = time + rand(400, 900);
          return;
        }
        const t = this.randomNear(a, 60, 160);
        w.state = 'run';
        w.next = time + rand(350, 900);
        if (t) a.walkTo(t.x, t.y, { speed: BALANCE.meadow.dashSpeed, onBlocked: () => (w.next = 0) });
        return;
      }
      case 'patrol': {
        // Đi tuần qua lại giữa hai điểm, dừng ở hai đầu
        if (a.moving || time < w.next || !w.patrol) return;
        const pt = w.patrol;
        const dest = pt.toB ? pt.b : pt.a;
        const arrive = () => {
          pt.toB = !pt.toB;
          a.idle(pt.toB ? DIR.right : DIR.left);
          w.next = this.time.now + rand(900, 1600);
        };
        a.walkTo(dest.x, dest.y, { speed: BALANCE.meadow.patrolSpeed, onArrive: arrive, onBlocked: arrive });
        return;
      }
      case 'sleep':
        // Ngủ chắn giữa đường, không bao giờ dậy
        if (a.anim !== 'Sleep') a.play('Sleep');
        return;
      case 'bounce': {
        // Nhảy tưng tưng một chỗ, thỉnh thoảng nhích sang bên cạnh
        if (a.moving || time < w.next) return;
        if (w.state === 'idle' && Math.random() < 0.6) {
          a.play('Hop', a.dir);
          w.state = 'hop';
          w.next = time + rand(3000, 6000);
          return;
        }
        const home = w.home ?? { x: a.x, y: a.y };
        const t = { x: home.x + rand(-44, 44), y: home.y + rand(-24, 24) };
        w.state = 'idle';
        if (this.blocked(t.x, t.y, a.id)) {
          w.next = time + 500;
          return;
        }
        a.walkTo(t.x, t.y, {
          speed: BALANCE.meadow.walkSpeed,
          onArrive: () => {
            a.play('Hop', DIR.down);
            w.state = 'hop';
            w.next = this.time.now + rand(3000, 6000);
          },
          onBlocked: () => (w.next = this.time.now + 500),
        });
        w.next = Infinity;
        return;
      }
      case 'slow':
        // Đứng yên, thỉnh thoảng quay đầu chậm chạp
        if (w.state === 'noticed' || time < w.next) return;
        a.idle(pickOne([DIR.down, DIR.downLeft, DIR.downRight, DIR.left, DIR.right]));
        w.next = time + rand(4000, 8000);
        return;
      case 'hide':
        this.thinkEevee(w, time);
        return;
      case 'phase':
        this.thinkGengar(w, time);
        return;
      default:
        this.wander(w, time);
    }
  }

  /** Con chưa có cách di chuyển riêng: đi lang thang, nghỉ một lúc rồi đi tiếp. */
  private wander(w: Wild, time: number) {
    const a = w.actor;
    if (a.moving || time < w.next) return;
    const t = this.randomNear(a, 60, 160);
    const rest = () => (w.next = this.time.now + rand(1200, 3500));
    w.next = Infinity;
    if (t) a.walkTo(t.x, t.y, { speed: BALANCE.meadow.walkSpeed, onArrive: rest, onBlocked: rest });
    else rest();
  }

  /** Eevee nấp sau bụi cỏ, thỉnh thoảng ló ra nhìn rồi lại nấp, đôi khi chạy sang bụi khác. */
  private thinkEevee(w: Wild, time: number) {
    const a = w.actor;
    if (a.moving || time < w.next) return;
    const bush = MEADOW.bushes[w.bush ?? 0];
    const hidePos = { x: bush.x, y: bush.y - 10 };
    switch (w.state) {
      case 'hidden': {
        const side = Math.random() < 0.5 ? -1 : 1;
        const peek = { x: bush.x + side * 34, y: bush.y + 6 };
        w.state = 'peeking';
        w.next = Infinity;
        const look = () => {
          a.play('LookUp', DIR.down);
          w.next = this.time.now + rand(1800, 3000);
        };
        a.walkTo(peek.x, peek.y, { speed: 52, onArrive: look, onBlocked: look });
        return;
      }
      case 'peeking': {
        w.next = Infinity;
        const settle = () => {
          a.idle(DIR.down);
          w.state = 'hidden';
          w.next = this.time.now + rand(2500, 4500);
        };
        if (Math.random() < 0.35) {
          const others = MEADOW.bushes.map((_, i) => i).filter((i) => i !== w.bush);
          const target = pickOne(others);
          const nb = MEADOW.bushes[target];
          a.walkTo(nb.x, nb.y - 10, {
            speed: 68,
            onArrive: () => {
              w.bush = target;
              settle();
            },
            onBlocked: () => a.walkTo(hidePos.x, hidePos.y, { speed: 68, onArrive: settle, onBlocked: settle }),
          });
        } else {
          a.walkTo(hidePos.x, hidePos.y, { speed: 52, onArrive: settle, onBlocked: settle });
        }
        return;
      }
      default:
        w.state = 'hidden';
        w.next = time + 1000;
    }
  }

  /** Gengar hiện 4 giây (lang thang chậm), ẩn 2 giây rồi hiện ở chỗ khác. Lúc ẩn không bấm được. */
  private thinkGengar(w: Wild, time: number) {
    const a = w.actor;
    const m = BALANCE.meadow;
    if (w.state === 'visible') {
      if (time >= w.next) {
        w.state = 'fading';
        a.stop();
        if (this.hovered === w) this.onHover(-100, -100);
        this.tweens.addCounter({
          from: 1, to: 0, duration: 300,
          onUpdate: (t) => a.setAlpha(t.getValue() ?? 0),
          onComplete: () => {
            a.setVisible(false);
            w.state = 'hidden';
            w.next = this.time.now + m.gengarHiddenMs - 300;
          },
        });
        return;
      }
      if (!a.moving && Math.random() < 0.02) {
        const t = this.randomNear(a, 20, 60);
        if (t) a.walkTo(t.x, t.y, { speed: 28 });
      }
    } else if (w.state === 'hidden' && time >= w.next) {
      const spot = this.randomFreeSpot(a.id);
      a.setPos(spot.x, spot.y);
      a.setVisible(true);
      a.setAlpha(0);
      w.state = 'appearing';
      this.tweens.addCounter({
        from: 0, to: 1, duration: 300,
        onUpdate: (t) => a.setAlpha(t.getValue() ?? 1),
        onComplete: () => {
          w.state = 'visible';
          w.next = this.time.now + m.gengarVisibleMs - 300;
        },
      });
    }
  }

  // ---------------------------------------------------------------------------
  // Chuột: rê để xem tên, bấm để làm quen
  // ---------------------------------------------------------------------------

  private pick(x: number, y: number): Wild | null {
    const pickable = this.wilds.filter((w) => w.actor.def.meadow !== 'phase' || w.state === 'visible' || w.state === 'appearing');
    return pickNearest(pickable, (w) => w.actor, x, y);
  }

  private onHover(x: number, y: number) {
    if (this.locked) return;
    const w = this.pick(x, y);
    if (w !== this.hovered) {
      if (this.hovered?.state === 'noticed') {
        this.hovered.state = 'idle';
        this.hovered.next = this.time.now + 1500;
      }
      this.hovered = w;
      this.hoverSince = this.time.now;
    }
    this.input.setDefaultCursor(w ? 'pointer' : 'default');
    if (!w) {
      this.nameTag.style.display = 'none';
      return;
    }
    const d = w.actor.def;
    this.nameTag.style.display = 'block';
    this.nameTag.style.left = `${Math.round(w.actor.x)}px`;
    this.nameTag.style.top = `${Math.round(w.actor.headY() - 6)}px`;
    this.nameTag.textContent = `${d.name} · ${DIFFICULTY_NAMES[d.difficulty]}`;
  }

  private onClick(x: number, y: number) {
    if (this.locked) return;
    const w = this.pick(x, y);
    if (!w) return;
    this.locked = true;
    this.nameTag.style.display = 'none';
    sfx.click();
    const a = w.actor;
    a.stop(false);
    if (a.def.meadow === 'slow') {
      // Psyduck phản ứng trễ 1 giây
      this.time.delayedCall(BALANCE.meadow.psyduckDelayMs, () => {
        a.idle(DIR.down);
        this.bubble(a, '!');
        this.time.delayedCall(350, () => this.startEncounter(a.id));
      });
      return;
    }
    if (a.def.meadow !== 'sleep') a.idle(DIR.down);
    this.bubble(a, '!');
    this.time.delayedCall(300, () => this.startEncounter(a.id));
  }

  private startEncounter(id: PokemonId) {
    this.input.enabled = false;
    this.cameras.main.fadeOut(250);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Encounter', { id }));
  }

  private bubble(a: Actor, text: string) {
    const el = mountUI(this, h('div', { class: 'name-tag', style: { left: `${Math.round(a.x)}px`, top: `${Math.round(a.headY() - (this.nameTag.style.display === 'block' ? 34 : 6))}px`, fontSize: '26px', color: 'var(--p-ui-border)' } }, text));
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
    this.awayInfo = mountUI(this, h('div', { class: 'abs panel muted', style: { left: '12px', top: '48px', padding: '4px 10px 2px', fontSize: '20px', display: 'none' } }));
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
          'Rê chuột để xem tên, bấm vào một Pokémon để làm quen'),
      );
    }
    this.nameTag = mountUI(this, h('div', { class: 'name-tag', style: { display: 'none' } }));
  }

  private lastAwayText = '';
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
