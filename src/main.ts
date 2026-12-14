import '@fontsource/vt323';
import './style.css';
import Phaser from 'phaser';
import { GAME_W, GAME_H, onLayoutChange, relayout } from './ui/stage';
import { initGesturePanel } from './gesture';
import { applyPaletteCss } from './ui/theme';
import { PALETTE } from './config/palette';
import { sfx } from './audio/sfx';
import { music } from './audio/music';
import { save } from './state/save';
import { BootScene } from './scenes/Boot';
import { SpriteLabScene } from './scenes/SpriteLab';
import { TitleScene } from './scenes/Title';
import { MeadowScene } from './scenes/Meadow';
import { EncounterScene } from './scenes/Encounter';
import { HomeScene } from './scenes/Home';
import { CreditsScene } from './scenes/Credits';

applyPaletteCss();
relayout();
initGesturePanel();

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: GAME_W,
  height: GAME_H,
  pixelArt: true,
  roundPixels: true,
  backgroundColor: PALETTE.skyHorizon,
  // #game có đúng cỡ #stage (tính trong stage.ts), FIT phóng canvas vừa khít vào đó
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  // Âm thanh tự tạo bằng Web Audio trong src/audio/sfx.ts và src/audio/music.ts
  audio: { noAudio: true },
  scene: [BootScene, TitleScene, MeadowScene, EncounterScene, HomeScene, CreditsScene, SpriteLabScene],
});

onLayoutChange(() => {
  game.scale.refresh();
  // Kích thước #stage mới chỉ có sau khi trình duyệt dàn trang lại: đo lại ở khung hình sau
  requestAnimationFrame(() => game.scale.refresh());
});
window.addEventListener('resize', relayout);

// Nhạc nền (docs/POKEPAT-NHAC.md Bước 4). Trình duyệt chặn tự phát, nên đợi lần bấm chuột hoặc phím đầu tiên.
let unlocked = false;
const wantMusic = () => unlocked && save.music && !save.muted && !document.hidden;
const unlock = () => {
  if (unlocked) return;
  unlocked = true;
  window.removeEventListener('pointerdown', unlock, true);
  window.removeEventListener('keydown', unlock, true);
  if (wantMusic()) music.start();
};
window.addEventListener('pointerdown', unlock, true);
window.addEventListener('keydown', unlock, true);
// Tab bị ẩn thì dừng nhạc, quay lại thì phát tiếp
document.addEventListener('visibilitychange', () => {
  if (document.hidden) music.stop();
  else if (wantMusic()) music.start();
});

// Tiếng "tách" nhỏ khi bấm nút giao diện
document.getElementById('ui')?.addEventListener('click', (e) => {
  if ((e.target as HTMLElement).closest('.btn')) sfx.click();
});

// Chỉ khi chạy npm run dev: mở console gõ __game để soi trạng thái
if (import.meta.env.DEV) (window as unknown as { __game: Phaser.Game }).__game = game;
