import Phaser from 'phaser';
import { h, mountUI } from '../ui/dom';
import {
  CREDITS_KEY, CREDITS_URL, MANIFEST_KEY, MANIFEST_URL,
  queueSprites, registerAnimations, setManifest, type Manifest,
} from '../sprites/pmd';
import { registerIcons } from '../sprites/pixelArt';
import { registerBackdrops } from '../sprites/backdrops';
import { registerMeadowArt } from '../sprites/meadowArt';
import { registerRoomArt } from '../sprites/roomArt';
import { params } from '../state/params';

/** Nạp manifest, sprite, tạo animation và hình vẽ bằng code, rồi chuyển màn. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload() {
    this.load.json(MANIFEST_KEY, MANIFEST_URL);
    this.load.json(CREDITS_KEY, CREDITS_URL);
  }

  create() {
    const fill = h('div', { class: 'fill', style: { width: '0%' } });
    const status = h('p', { class: 'muted', style: { fontSize: '22px', margin: 0 } }, 'Đang nạp sprite...');
    mountUI(
      this,
      h(
        'div',
        { class: 'layer col', style: { alignItems: 'center', justifyContent: 'center', gap: '16px' } },
        h('h1', { style: { fontSize: '52px', color: 'var(--p-ui-border)' } }, 'Pokémon: Làm Quen & Vuốt Ve'),
        h('div', { class: 'bar', style: { width: '320px' } }, fill),
        status,
      ),
    );

    const manifest = this.cache.json.get(MANIFEST_KEY) as Manifest | undefined;
    if (!manifest?.pokemon) {
      status.textContent = 'Không đọc được assets/pmd/manifest.json. Hãy chạy: npm run assets';
      return;
    }
    setManifest(manifest);
    queueSprites(this.load);

    this.load.on('progress', (v: number) => (fill.style.width = `${Math.round(v * 100)}%`));
    this.load.on('loaderror', (file: Phaser.Loader.File) => {
      console.error('Không tải được', file.src);
      status.textContent = `Không tải được ${file.key}`;
    });
    this.load.once('complete', () => {
      registerAnimations(this.anims);
      registerIcons(this.textures);
      registerBackdrops(this.textures);
      registerMeadowArt(this.textures);
      registerRoomArt(this.textures);
      this.scene.start(params.lab ? 'SpriteLab' : params.debug ? 'Home' : 'Title');
    });
    this.load.start();
  }
}
