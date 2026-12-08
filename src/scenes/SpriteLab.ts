import Phaser from 'phaser';
import { POKEMON, PET_LABELS, LABEL_NAMES, getPokemon, expressionFor, type PokemonId } from '../config/pokemon';
import { DIR_ARROWS, animDurationMs, playAnim, portraitUrl, spritesOf } from '../sprites/pmd';
import { h, mountUI } from '../ui/dom';
import { hex } from '../config/palette';
import { engine, ensureGestureInput, setGesturePanelVisible } from '../gesture';
import type { GestureLabel } from '../gesture/types';

const CENTER = { x: 250, y: 300 };

/** Phòng thử sprite: mở bằng ?lab=1. */
export class SpriteLabScene extends Phaser.Scene {
  private id: PokemonId = 'pikachu';
  private anim = 'Walk';
  private dir = 2;
  private emotion = 'Normal';
  private zoom = 4;
  private gesture: GestureLabel | null = null;
  private sprite!: Phaser.GameObjects.Sprite;
  private frameBox!: Phaser.GameObjects.Graphics;
  private panel!: HTMLElement;
  private info!: HTMLElement;
  private portrait!: HTMLImageElement;

  constructor() {
    super('SpriteLab');
  }

  create() {
    // Nền ô vuông và dấu tâm khung để kiểm tra canh giữa
    const g = this.add.graphics();
    for (let y = 0; y < 540; y += 20) {
      for (let x = 0; x < 500; x += 20) {
        g.fillStyle(((x + y) / 20) % 2 ? hex('wall') : hex('wallSide'));
        g.fillRect(x, y, 20, 20);
      }
    }
    g.fillStyle(hex('heart'), 0.9);
    g.fillRect(CENTER.x - 24, CENTER.y, 49, 2);
    g.fillRect(CENTER.x, CENTER.y - 24, 2, 49);

    this.sprite = this.add.sprite(CENTER.x, CENTER.y, '__DEFAULT');
    this.frameBox = this.add.graphics();

    this.portrait = h('img', { class: 'portrait', width: 160, height: 160, alt: '' });
    this.info = h('div', { class: 'muted', style: { fontSize: '20px', lineHeight: '1.15' } });
    mountUI(
      this,
      h(
        'div',
        { class: 'abs col', style: { left: '12px', top: '12px', width: '220px' } },
        this.portrait,
        this.info,
      ),
    );
    this.panel = mountUI(this, h('div', { class: 'abs panel scroll', style: { left: '504px', top: '8px', width: '448px', height: '524px' } }));

    ensureGestureInput();
    setGesturePanelVisible(true);
    engine.setMode('pet');
    engine.onPet = (label) => this.showGesture(label);
    this.events.once('shutdown', () => {
      engine.onPet = () => {};
      engine.onThrow = () => {};
      engine.setMode('pet');
    });

    this.refresh();
  }

  private showGesture(label: GestureLabel | null) {
    this.gesture = label;
    const p = getPokemon(this.id);
    const [emotion, anim] = label ? expressionFor(p, label) : p.idle;
    this.emotion = emotion;
    this.anim = anim;
    this.dir = 0;
    this.refresh();
  }

  private refresh() {
    const s = spritesOf(this.id);
    if (!s.anims[this.anim]) this.anim = 'Idle';
    const a = s.anims[this.anim];

    playAnim(this.sprite, this.id, this.anim, this.dir);
    this.sprite.setScale(this.zoom);
    this.frameBox.clear();
    this.frameBox.lineStyle(2, hex('uiBorder'), 0.6);
    this.frameBox.strokeRect(
      CENTER.x - (a.frameWidth * this.zoom) / 2,
      CENTER.y - (a.frameHeight * this.zoom) / 2,
      a.frameWidth * this.zoom,
      a.frameHeight * this.zoom,
    );

    this.portrait.src = portraitUrl(this.id, this.emotion);
    this.info.replaceChildren(
      h('div', { style: { color: 'var(--p-ui-border)', fontSize: '24px' } }, `${s.name} #${s.dex}`),
      h('div', {}, `${this.anim}${a.copyOf ? ` (= ${a.copyOf})` : ''}`),
      h('div', {}, `Khung ${a.frameWidth}×${a.frameHeight}`),
      h('div', {}, `${a.cols} cột × ${a.rows} hàng`),
      h('div', {}, `Một vòng ${Math.round(animDurationMs(this.id, this.anim))} ms`),
      h('div', {}, `Chân dung: ${this.emotion}`),
      ...(this.gesture ? [h('div', { style: { color: 'var(--p-ui-border)' } }, `Động tác: ${this.gesture}`)] : []),
    );

    const btn = (label: string, active: boolean, onclick: () => void, title?: string) =>
      h('button', { class: `btn ${active ? 'on' : 'ghost'}`, onclick, title }, label);
    const section = (title: string, ...items: HTMLElement[]) =>
      h('div', { style: { marginBottom: '12px' } },
        h('div', { class: 'muted', style: { marginBottom: '4px' } }, title),
        h('div', { class: 'row', style: { flexWrap: 'wrap', gap: '4px' } }, ...items));

    const p = getPokemon(this.id);
    this.panel.replaceChildren(
      h('div', { style: { color: 'var(--p-ui-border)', fontSize: '26px', marginBottom: '8px' } }, 'Phòng thử sprite'),
      section('Pokémon', ...POKEMON.map((q) => btn(q.name, q.id === this.id, () => {
        this.id = q.id;
        this.emotion = 'Normal';
        this.gesture = null;
        this.refresh();
      }))),
      section('Động tác (chân dung + animation)',
        ...PET_LABELS.map((l) => {
          const [e, an] = p.expressions[l];
          return btn(LABEL_NAMES[l], this.gesture === l, () => this.showGesture(l), `${e} + ${an}`);
        }),
        btn('Bình thường', this.gesture === null && this.emotion === p.idle[0] && this.anim === p.idle[1], () => this.showGesture(null)),
      ),
      section('Animation', ...Object.keys(s.anims).map((name) => btn(name, name === this.anim, () => {
        this.anim = name;
        this.gesture = null;
        this.refresh();
      }))),
      section(a.rows === 1 ? 'Hướng (animation này chỉ có 1 hàng)' : 'Hướng',
        ...DIR_ARROWS.map((arrow, d) => {
          const b = btn(arrow, d === this.dir, () => {
            this.dir = d;
            this.refresh();
          });
          b.disabled = a.rows === 1 && d !== 0;
          return b;
        })),
      section('Chân dung', ...Object.keys(s.portraits).map((e) => btn(e, e === this.emotion, () => {
        this.emotion = e;
        this.refresh();
      }))),
      section('Phóng to', ...[2, 3, 4, 6].map((z) => btn(`${z}x`, z === this.zoom, () => {
        this.zoom = z;
        this.refresh();
      }))),
      h('p', { class: 'muted', style: { margin: '8px 0 0', lineHeight: '1.15' } },
        'Giữ phím 1–5 để thử nguồn động tác. Mở trang không có ?lab=1 để vào game.'),
    );
  }
}
