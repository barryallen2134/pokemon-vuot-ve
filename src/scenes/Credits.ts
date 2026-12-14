import Phaser from 'phaser';
import { isFormId } from '../config/evolution';
import { CREDITS_KEY } from '../sprites/pmd';
import { h, mountUI } from '../ui/dom';
import { portrait } from '../ui/hud';
import { isPokemonId } from '../config/pokemon';
import { MUSIC } from '../config/audio';
import { MAX_OFFSET, addMeadowBackdrop } from '../sprites/meadowBackdrop';

interface Artist {
  name: string;
  contact: string | null;
  items: string[];
}

interface CreditsFile {
  site: string;
  repo: string;
  license: string;
  licenseUrl: string;
  pokemon: { id: string; name: string; dex: string; sprite: Artist[]; portrait: Artist[] }[];
}

const link = (href: string, text: string) =>
  h('a', { href, target: '_blank', rel: 'noopener noreferrer', style: { color: 'var(--p-ui-border)' } }, text);

function artists(list: Artist[]) {
  if (list.length === 0) return h('span', { class: 'muted' }, 'không rõ');
  const parts: (HTMLElement | string)[] = [];
  list.forEach((a, i) => {
    if (i > 0) parts.push(', ');
    parts.push(a.contact ? link(a.contact, a.name) : h('span', {}, a.name));
  });
  return h('span', {}, ...parts);
}

/** Mục "Nhạc nền" (docs/POKEPAT-NHAC.md mục 4). Nguồn file MIDI lấy từ MUSIC.sourceUrl. */
function musicCredit() {
  const src = MUSIC.sourceUrl as string;
  return h('div', { class: 'col', style: { gap: '4px', margin: '12px 0 4px', lineHeight: '1.15' } },
    h('div', { style: { color: 'var(--p-ui-border)' } }, 'Nhạc nền'),
    h('div', {},
      'Littleroot Town, Pokémon Ruby & Sapphire. © Nintendo, Creatures, GAME FREAK. Bản MIDI chép lại: ',
      src ? link(src, src) : '<nguồn tải file>',
      '. Phát lại bằng âm thanh 8-bit tự tạo.'));
}

/** Màn Credits: người vẽ theo từng Pokémon, link PMDCollab và giấy phép; nhạc nền. */
export class CreditsScene extends Phaser.Scene {
  constructor() {
    super('Credits');
  }

  create() {
    this.input.enabled = true;
    addMeadowBackdrop(this).setOffset(MAX_OFFSET * 0.25);
    this.cameras.main.fadeIn(200);

    const data = this.cache.json.get(CREDITS_KEY) as CreditsFile | undefined;
    const rows = (data?.pokemon ?? []).map((p) =>
      h('div', { class: 'row', style: { alignItems: 'flex-start', gap: '12px', padding: '6px 0', borderBottom: '2px solid var(--p-cloud-shade)' } },
        isPokemonId(p.id) || isFormId(p.id) ? portrait(p.id, 'Normal', 2).el : null,
        h('div', { class: 'col', style: { gap: '4px', lineHeight: '1.1' } },
          h('div', {}, h('span', { style: { color: 'var(--p-ui-border)' } }, p.name), h('span', { class: 'muted' }, ` #${p.dex}`)),
          h('div', {}, h('span', { class: 'muted' }, 'Sprite: '), artists(p.sprite)),
          h('div', {}, h('span', { class: 'muted' }, 'Chân dung: '), artists(p.portrait)))));

    mountUI(
      this,
      h('div', { class: 'abs panel col', style: { left: '48px', top: '20px', width: '864px', height: '500px', gap: '8px' } },
        h('div', { class: 'row', style: { justifyContent: 'space-between' } },
          h('h2', { style: { fontSize: '36px', color: 'var(--p-ui-border)' } }, 'Credits'),
          h('button', { class: 'btn ghost', onclick: () => this.back() }, 'Quay lại')),
        h('div', { class: 'scroll col', style: { flex: '1', gap: '0', fontSize: '22px', paddingRight: '8px' } },
          h('p', { style: { margin: '0 0 8px', lineHeight: '1.15' } },
            'Sprite và chân dung Pokémon lấy từ ',
            link('https://sprites.pmdcollab.org/', 'PMDCollab SpriteCollab'),
            ' (sprites.pmdcollab.org), giấy phép ',
            link(data?.licenseUrl ?? 'https://creativecommons.org/licenses/by-nc/4.0/', data?.license ?? 'CC BY-NC 4.0'),
            '. Nhiều hình gốc do CHUNSOFT làm cho game Pokémon Mystery Dungeon.'),
          ...rows,
          h('p', { style: { margin: '12px 0 4px', lineHeight: '1.15' } },
            'Nền, đồ vật, bóng, hiệu ứng và âm thanh 8-bit do nhóm tự vẽ và tạo bằng code. ',
            'Font ', link('https://fonts.google.com/specimen/VT323', 'VT323'), ' (SIL Open Font License). ',
            'Game engine ', link('https://phaser.io/', 'Phaser 3'), ' (MIT).'),
          h('p', { style: { margin: '4px 0', color: 'var(--p-ui-border)', lineHeight: '1.15' } },
            'Đồ án học tập phi thương mại. Pokémon thuộc Nintendo, Creatures, GAME FREAK.'),
          MUSIC.enabled ? musicCredit() : null)),
    );

    this.input.keyboard?.once('keydown-ESC', () => this.back());
  }

  private back() {
    if (!this.input.enabled) return;
    this.input.enabled = false;
    this.cameras.main.fadeOut(180);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Title'));
  }
}
