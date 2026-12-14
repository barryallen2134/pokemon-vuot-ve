import Phaser from 'phaser';
import { Actor } from '../sprites/actor';
import { MAX_OFFSET, addMeadowBackdrop, type MeadowBackdrop } from '../sprites/meadowBackdrop';
import { VIEW, depthScale } from '../config/view';
import { DIR } from '../sprites/pmd';
import { prefersReducedMotion } from '../ui/motion';
import { params } from '../state/params';
import { POKEMON, POKEMON_IDS } from '../config/pokemon';
import { save } from '../state/save';
import { confirmDialog, h, mountUI, toast, uiRoot } from '../ui/dom';
import { icon, muteButton } from '../ui/hud';

/** Bảng Động tác trong SPEC. */
const GESTURES: [key: string, name: string, pose: string, label: string][] = [
  ['1', 'Gãi cằm', 'Lòng bàn tay ngửa, các ngón cong như móc', 'gai_cam'],
  ['2', 'Chọc má', 'Chỉ giơ ngón trỏ, hướng ngang', 'choc_ma'],
  ['3', 'Ôm má', 'Hai tay khum như nâng khuôn mặt', 'om_ma'],
  ['4', 'Cụng tay / cầm bóng', 'Nắm đấm hướng vào camera', 'cung_tay'],
  ['5', 'Thả bóng', 'Lòng bàn tay hướng vào camera, ngón chỉ lên', 'xoe_tay'],
  ['–', 'Nghỉ', 'Hạ tay xuống hoặc để tay ra ngoài khung', 'khong_lam_gi'],
];

/** Pokémon đi ngang qua màn mở đầu (x tính theo thế giới đồng cỏ). */
interface Walker {
  actor: Actor;
  worldX: number;
  dir: 1 | -1;
}

const WALK_SPEED = 44;
const WALK_LANES = [452, 476, 498];
/** Nền tự cuộn qua lại hết bề rộng đồng cỏ trong khoảng này (ms). */
const SCROLL_MS = 60_000;

/** Màn mở đầu: Bắt đầu, Hướng dẫn động tác, Credits. */
export class TitleScene extends Phaser.Scene {
  private walkers: Walker[] = [];
  private backdrop!: MeadowBackdrop;
  private offset = { x: 0 };
  private nextId = 0;

  constructor() {
    super('Title');
  }

  create() {
    this.input.enabled = true;
    this.backdrop = addMeadowBackdrop(this);
    this.offset = { x: MAX_OFFSET * 0.25 };
    this.backdrop.setOffset(this.offset.x);
    if (!prefersReducedMotion()) {
      this.tweens.add({ targets: this.offset, x: MAX_OFFSET * 0.75, duration: SCROLL_MS / 2, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
    this.cameras.main.fadeIn(300);

    this.walkers = [];
    this.nextId = Math.floor(Math.random() * POKEMON_IDS.length);
    WALK_LANES.forEach((y, i) => this.spawnWalker(y, i % 2 ? -1 : 1, 120 + i * 300));

    const caught = save.caughtCount();
    const buttons = h('div', { class: 'col', style: { gap: '8px', alignItems: 'stretch', width: '300px' } },
      h('button', { class: 'btn good big', onclick: () => this.go('Meadow') }, caught ? 'Ra đồng cỏ' : 'Bắt đầu'),
      caught > 0 || params.debug
        ? h('button', { class: 'btn big', onclick: () => this.go('Home') }, `Về nhà (${params.debug ? POKEMON.length : caught} bạn)`)
        : null,
      h('button', { class: 'btn big', onclick: () => this.showGuide() }, 'Hướng dẫn động tác'),
      h('button', { class: 'btn big', onclick: () => this.go('Credits') }, 'Credits'),
      save.hasProgress()
        ? h('button', { class: 'btn danger', onclick: () => void this.resetSave() }, 'Chơi lại từ đầu')
        : null,
    );

    // Đủ 5 nút (đã có tiến trình) thì nút cuối phải kết thúc trên dòng chú thích ở đáy (y ≈ 510)
    mountUI(
      this,
      h('div', { class: 'layer col', style: { alignItems: 'center', paddingTop: '18px', gap: '8px' } },
        h('h1', { class: 'title-logo' }, 'PokePat'),
        h('p', { class: 'title-sub' }, 'Làm quen & vuốt ve Pokémon'),
        h('p', { class: 'panel', style: { margin: '0 0 4px', fontSize: '24px', padding: '6px 14px 4px' } }, `Gặp ${POKEMON.length} Pokémon hoang dã, làm quen bằng động tác tay, ném bóng rồi đưa về nhà vuốt ve.`),
        buttons),
    );
    mountUI(this, h('div', { class: 'abs', style: { right: '12px', top: '12px' } }, muteButton()));
    mountUI(
      this,
      h('div', { class: 'abs center-text', style: { left: '0', right: '0', bottom: '6px' } },
        h('span', { class: 'panel', style: { fontSize: '18px', padding: '2px 10px 0' } }, 'Đồ án học tập phi thương mại. Pokémon thuộc Nintendo, Creatures, GAME FREAK.')),
    );

    this.events.once('shutdown', () => {
      for (const w of this.walkers) w.actor.destroy();
      this.walkers = [];
    });
  }

  /** Một Pokémon bước vào từ mép trái hoặc phải, đi ngang qua rồi biến mất ở mép kia. */
  private spawnWalker(y: number, dir: 1 | -1, screenX?: number) {
    const id = POKEMON_IDS[this.nextId++ % POKEMON_IDS.length];
    const x = screenX ?? (dir === 1 ? -80 : VIEW.width + 80);
    const actor = new Actor(this, id, x, y, depthScale(y));
    actor.play('Walk', dir === 1 ? DIR.right : DIR.left);
    this.walkers.push({ actor, worldX: x + this.offset.x, dir });
  }

  update(_time: number, delta: number) {
    this.backdrop.setOffset(this.offset.x);
    this.backdrop.update(delta);
    for (const w of [...this.walkers]) {
      w.worldX += (w.dir * WALK_SPEED * delta) / 1000;
      const sx = w.worldX - this.offset.x;
      w.actor.setPos(sx, w.actor.y);
      if ((w.dir === 1 && sx > VIEW.width + 100) || (w.dir === -1 && sx < -100)) {
        const y = w.actor.y;
        w.actor.destroy();
        this.walkers = this.walkers.filter((o) => o !== w);
        this.spawnWalker(y, w.dir === 1 ? -1 : 1);
      }
    }
  }

  private async resetSave() {
    const ok = await confirmDialog('Xóa toàn bộ Pokémon đã thu phục và điểm thân thiết? Không hoàn tác được.', 'Xóa và chơi lại', 'Thôi');
    if (!ok) return;
    save.reset();
    toast('Đã xóa tiến trình. Chơi lại từ đầu nhé!');
    this.scene.restart();
  }

  private showGuide() {
    const close = () => backdrop.remove();
    const rows = GESTURES.map(([key, name, pose, label]) =>
      h('tr', {},
        h('td', {}, h('kbd', {}, key)),
        h('td', { style: { color: 'var(--p-ui-border)', whiteSpace: 'nowrap' } }, name),
        h('td', {}, pose),
        h('td', { class: 'muted' }, label)));
    const backdrop = h('div', { class: 'modal-backdrop', onclick: (e: Event) => e.target === backdrop && close() },
      h('div', { class: 'panel col', style: { width: '840px', gap: '10px', fontSize: '22px', lineHeight: '1.15' } },
        h('div', { class: 'row', style: { justifyContent: 'space-between' } },
          h('h2', { style: { fontSize: '32px', color: 'var(--p-ui-border)' } }, 'Hướng dẫn động tác'),
          h('button', { class: 'btn ghost', onclick: close }, 'Đóng')),
        h('table', { class: 'guide' }, ...rows),
        h('div', { class: 'col', style: { gap: '4px' } },
          h('div', {}, '1. Đồng cỏ: bấm vào một Pokémon để tiếp cận.'),
          h('div', {}, '2. Làm quen: giữ một động tác khoảng nửa giây. Động tác nó thích làm thanh tin tưởng tăng, động tác nó ghét làm thanh giảm. Về 0 thì nó bỏ chạy.'),
          h('div', {}, '3. Ném bóng: tin tưởng từ 60 thì bấm "Lấy bóng", nắm tay rồi xòe tay để ném. Mỗi lần gặp có 3 bóng.'),
          h('div', {}, '4. Ở nhà: chọn một bạn rồi vuốt ve để tăng thân thiết (mỗi 20 điểm là một ', icon('heart', 18, 16), ').')),
        h('div', { class: 'muted' }, 'Không có webcam? Giữ phím 1–5 hoặc giữ nút trong khung "Động tác" ở góc màn hình.')));
    uiRoot().append(backdrop);
    this.events.once('shutdown', close);
  }

  private go(scene: string) {
    if (!this.input.enabled) return;
    this.input.enabled = false;
    this.cameras.main.fadeOut(220);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start(scene));
  }
}
