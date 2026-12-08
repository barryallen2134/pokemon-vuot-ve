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

/** Có file lỗi thì để người chơi đọc danh sách trong khoảng này rồi mới vào game. */
const FAIL_WAIT_MS = 4000;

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
    const percent = h('span', { class: 'bar-num' }, '0%');
    const status = h('p', { style: { fontSize: '24px', margin: 0 } }, 'Đang nạp sprite...');
    const errors = h('div', { class: 'panel col', style: { display: 'none', width: '640px', fontSize: '20px', lineHeight: '1.15', gap: '6px' } });
    mountUI(
      this,
      h(
        'div',
        { class: 'layer col', style: { alignItems: 'center', justifyContent: 'center', gap: '16px' } },
        h('h1', { class: 'title-logo', style: { fontSize: '56px' } }, 'Pokémon: Làm Quen & Vuốt Ve'),
        h('div', { class: 'bar-row' }, h('div', { class: 'bar', style: { width: '420px' } }, fill), percent),
        status,
        errors,
      ),
    );

    const manifest = this.cache.json.get(MANIFEST_KEY) as Manifest | undefined;
    if (!manifest?.pokemon) {
      status.textContent = 'Không đọc được assets/pmd/manifest.json. Hãy chạy: npm run assets';
      return;
    }
    setManifest(manifest);
    queueSprites(this.load);

    // Một file lỗi thì ghi tên file và chạy tiếp, không treo game.
    // So danh sách file đã xếp hàng với file đã vào cache: bắt được cả lỗi tải (404)
    // lẫn lỗi giải mã ảnh (máy chủ trả về trang HTML thay cho ảnh, không phát 'loaderror').
    const base = import.meta.env.BASE_URL;
    const queued = new Map<string, string>();
    for (const file of this.load.list.getArray()) {
      const src = String(file.url ?? file.key);
      queued.set(`${file.type}:${file.key}`, src.startsWith(base) ? src.slice(base.length) : src);
    }
    const done = new Set<string>();
    this.load.on('filecomplete', (key: string, type: string) => done.add(`${type}:${key}`));
    this.load.on('progress', (v: number) => {
      fill.style.width = `${Math.round(v * 100)}%`;
      percent.textContent = `${Math.round(v * 100)}%`;
    });
    this.load.on('fileprogress', () => {
      const count = this.load.totalComplete + this.load.totalFailed;
      status.textContent = `Đang nạp sprite... ${count}/${this.load.totalToLoad}`;
    });
    this.load.once('complete', () => {
      const failed = [...queued].filter(([k]) => !done.has(k)).map(([, name]) => name);
      for (const name of failed) console.error('Không tải được', name);
      registerAnimations(this.anims);
      registerIcons(this.textures);
      registerBackdrops(this.textures);
      registerMeadowArt(this.textures);
      registerRoomArt(this.textures);
      const next = () => this.scene.start(params.lab ? 'SpriteLab' : params.debug ? 'Home' : 'Title');
      if (failed.length === 0) {
        next();
        return;
      }
      status.textContent = `Không tải được ${failed.length} file. Game vẫn chạy, chỗ thiếu ảnh sẽ trống.`;
      errors.style.display = 'flex';
      const go = h('button', { class: 'btn good', onclick: () => { timer.remove(false); next(); } }, 'Tiếp tục');
      errors.replaceChildren(
        ...failed.slice(0, 6).map((f) => h('div', { style: { wordBreak: 'break-all' } }, f)),
        ...(failed.length > 6 ? [h('div', { class: 'muted' }, `... và ${failed.length - 6} file khác (xem console)`)] : []),
        h('div', { class: 'row end' }, go),
      );
      go.focus();
      const timer = this.time.delayedCall(FAIL_WAIT_MS, next);
    });
    this.load.start();
  }
}
