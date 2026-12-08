import Phaser from 'phaser';
import { Actor } from '../sprites/actor';
import { ART_SCALE } from '../sprites/backdrops';
import { SCALE, VIEW } from '../config/view';
import { DIR } from '../sprites/pmd';
import { params } from '../state/params';
import { save } from '../state/save';
import { confirmDialog, h, mountUI, toast, uiRoot } from '../ui/dom';
import { icon, muteButton } from '../ui/hud';

/** Bảng Động tác trong SPEC. */
const GESTURES: [key: string, name: string, pose: string, label: string][] = [
  ['1', 'Xoa đầu', 'Bàn tay xòe, úp xuống, nằm ngang', 'xoa_dau'],
  ['2', 'Gãi cằm', 'Lòng bàn tay ngửa, các ngón cong như móc', 'gai_cam'],
  ['3', 'Chọc má', 'Chỉ giơ ngón trỏ, hướng ngang', 'choc_ma'],
  ['4', 'Ôm má', 'Hai tay khum như nâng khuôn mặt', 'om_ma'],
  ['5', 'Cụng tay / cầm bóng', 'Nắm đấm hướng vào camera', 'cung_tay'],
  ['6', 'Thả bóng', 'Lòng bàn tay hướng vào camera, ngón chỉ lên', 'xoe_tay'],
];

/** Màn mở đầu: Bắt đầu, Hướng dẫn động tác, Credits. */
export class TitleScene extends Phaser.Scene {
  private actors: Actor[] = [];

  constructor() {
    super('Title');
  }

  create() {
    this.input.enabled = true;
    this.add.image(0, 0, 'bg:meadow').setOrigin(0).setScale(ART_SCALE).setDepth(-100);
    this.add.rectangle(0, 0, VIEW.width, VIEW.height, 0x1a1c2c, 0.45).setOrigin(0).setDepth(-50);
    this.cameras.main.fadeIn(300);

    this.actors = [
      new Actor(this, 'eevee', 150, 470, SCALE.homeRoom),
      new Actor(this, 'pikachu', 790, 462, SCALE.homeRoom),
      new Actor(this, 'charmander', 870, 510, SCALE.homeRoom),
      new Actor(this, 'jigglypuff', 80, 520, SCALE.homeRoom),
    ];
    this.actors[0].idle(DIR.downRight);
    this.actors[1].play('Nod', DIR.downLeft);
    this.actors[2].idle(DIR.left);
    this.actors[3].play('Hop', DIR.down);

    const caught = save.caughtCount();
    const buttons = h('div', { class: 'col', style: { gap: '10px', alignItems: 'stretch', width: '300px' } },
      h('button', { class: 'btn good big', onclick: () => this.go('Meadow') }, caught ? 'Ra đồng cỏ' : 'Bắt đầu'),
      caught > 0 || params.debug
        ? h('button', { class: 'btn big', onclick: () => this.go('Home') }, `Về nhà (${params.debug ? 7 : caught} bạn)`)
        : null,
      h('button', { class: 'btn big', onclick: () => this.showGuide() }, 'Hướng dẫn động tác'),
      h('button', { class: 'btn big', onclick: () => this.go('Credits') }, 'Credits'),
      save.hasProgress()
        ? h('button', { class: 'btn danger', onclick: () => void this.resetSave() }, 'Chơi lại từ đầu')
        : null,
    );

    mountUI(
      this,
      h('div', { class: 'layer col', style: { alignItems: 'center', paddingTop: '60px', gap: '12px' } },
        h('h1', { style: { fontSize: '60px', color: 'var(--c-yellow)', textShadow: '2px 2px 0 #1a1c2c, 4px 4px 0 #5d275d' } }, 'Pokémon: Làm Quen & Vuốt Ve'),
        h('p', { style: { margin: '0 0 16px', fontSize: '24px' } }, 'Gặp 7 Pokémon hoang dã, làm quen bằng động tác tay, ném bóng rồi đưa về nhà vuốt ve.'),
        buttons),
    );
    mountUI(this, h('div', { class: 'abs', style: { right: '12px', top: '12px' } }, muteButton()));
    mountUI(
      this,
      h('div', { class: 'abs muted center-text', style: { left: '0', right: '0', bottom: '8px', fontSize: '18px' } },
        'Đồ án học tập phi thương mại. Pokémon thuộc Nintendo, Creatures, GAME FREAK.'),
    );

    this.events.once('shutdown', () => {
      for (const a of this.actors) a.destroy();
      this.actors = [];
    });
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
        h('td', { style: { color: 'var(--c-yellow)', whiteSpace: 'nowrap' } }, name),
        h('td', {}, pose),
        h('td', { class: 'muted' }, label)));
    const backdrop = h('div', { class: 'modal-backdrop', onclick: (e: Event) => e.target === backdrop && close() },
      h('div', { class: 'panel col', style: { width: '840px', gap: '10px', fontSize: '22px', lineHeight: '1.15' } },
        h('div', { class: 'row', style: { justifyContent: 'space-between' } },
          h('h2', { style: { fontSize: '32px', color: 'var(--c-yellow)' } }, 'Hướng dẫn động tác'),
          h('button', { class: 'btn ghost', onclick: close }, 'Đóng')),
        h('table', { class: 'guide' }, ...rows),
        h('div', { class: 'col', style: { gap: '4px' } },
          h('div', {}, '1. Đồng cỏ: bấm vào một Pokémon để tiếp cận.'),
          h('div', {}, '2. Làm quen: giữ một động tác khoảng nửa giây. Động tác nó thích làm thanh tin tưởng tăng, động tác nó ghét làm thanh giảm. Về 0 thì nó bỏ chạy.'),
          h('div', {}, '3. Ném bóng: tin tưởng từ 60 thì bấm "Lấy bóng", nắm tay rồi xòe tay để ném. Mỗi lần gặp có 3 bóng.'),
          h('div', {}, '4. Ở nhà: chọn một bạn rồi vuốt ve để tăng thân thiết (mỗi 20 điểm là một ', icon('heart', 18, 16), ').')),
        h('div', { class: 'muted' }, 'Không có webcam? Giữ phím 1–6 hoặc giữ nút trong khung "Động tác" ở góc màn hình.')));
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
