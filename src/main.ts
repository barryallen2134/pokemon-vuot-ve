import '@fontsource/vt323';
import './style.css';
import Phaser from 'phaser';
import { GAME_W, GAME_H, computeLayout, applyLayoutCss } from './ui/stage';
import { initGesturePanel } from './gesture';
import { applyPaletteCss } from './ui/theme';
import { PALETTE } from './config/palette';
import { sfx } from './audio/sfx';
import { BootScene } from './scenes/Boot';
import { SpriteLabScene } from './scenes/SpriteLab';
import { TitleScene } from './scenes/Title';
import { MeadowScene } from './scenes/Meadow';
import { EncounterScene } from './scenes/Encounter';
import { HomeScene } from './scenes/Home';
import { CreditsScene } from './scenes/Credits';

applyPaletteCss();
applyLayoutCss(computeLayout());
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
  // Âm thanh tự tạo bằng Web Audio trong src/audio/sfx.ts
  audio: { noAudio: true },
  scene: [BootScene, TitleScene, MeadowScene, EncounterScene, HomeScene, CreditsScene, SpriteLabScene],
});

window.addEventListener('resize', () => {
  applyLayoutCss(computeLayout());
  game.scale.refresh();
  // Kích thước #stage mới chỉ có sau khi trình duyệt dàn trang lại: đo lại ở khung hình sau
  requestAnimationFrame(() => game.scale.refresh());
});

// Tiếng "tách" nhỏ khi bấm nút giao diện
document.getElementById('ui')?.addEventListener('click', (e) => {
  if ((e.target as HTMLElement).closest('.btn')) sfx.click();
});

// Chỉ khi chạy npm run dev: mở console gõ __game để soi trạng thái
if (import.meta.env.DEV) (window as unknown as { __game: Phaser.Game }).__game = game;
