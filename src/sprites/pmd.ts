// Đọc manifest PMDCollab, nạp spritesheet, tạo animation và hàm playAnim dùng chung.
import Phaser from 'phaser';
import type { SpriteId } from '../config/evolution';
import { assetUrl } from '../ui/dom';

export interface AnimInfo {
  file: string;
  frameWidth: number;
  frameHeight: number;
  /** Thời lượng từng khung, đơn vị 1/60 giây. */
  durations: number[];
  cols: number;
  rows: number;
  copyOf?: string;
}

export interface PokemonSprites {
  dex: string;
  name: string;
  /** Dạng tiến hóa: loài gốc trong game. */
  base?: string;
  anims: Record<string, AnimInfo>;
  portraits: Record<string, string>;
}

export interface Manifest {
  /** 14 loài gốc và các dạng tiến hóa (src/config/evolution.ts). */
  pokemon: Record<SpriteId, PokemonSprites>;
}

/** 8 hướng theo thứ tự hàng trong spritesheet PMD. */
export const DIR = {
  down: 0,
  downRight: 1,
  right: 2,
  upRight: 3,
  up: 4,
  upLeft: 5,
  left: 6,
  downLeft: 7,
} as const;
export const DIR_ARROWS = ['↓', '↘', '→', '↗', '↑', '↖', '←', '↙'];

export const MANIFEST_KEY = 'pmd-manifest';
export const CREDITS_KEY = 'pmd-credits';
export const MANIFEST_URL = assetUrl('assets/pmd/manifest.json');
export const CREDITS_URL = assetUrl('assets/pmd/credits.json');

let manifest: Manifest | null = null;

export function setManifest(m: Manifest) {
  manifest = m;
}

export function getManifest(): Manifest {
  if (!manifest) throw new Error('Chưa nạp manifest.json');
  return manifest;
}

export function spritesOf(id: SpriteId): PokemonSprites {
  return getManifest().pokemon[id];
}

/** Có đủ sprite để hiện dạng này không (Idle đã nạp và có chân dung Normal). */
export function hasSprites(id: SpriteId, textures?: Phaser.Textures.TextureManager): boolean {
  const p = manifest?.pokemon[id];
  const idle = p?.anims.Idle;
  if (!p || !idle || !p.portraits.Normal) return false;
  return !textures || textures.exists(sheetKey(idle.file));
}

const sheetKey = (file: string) => `pmd:${file}`;
const animKey = (id: SpriteId, anim: string, dir: number) => `${id}:${anim}:${dir}`;

/** Xếp hàng nạp mọi spritesheet và chân dung có trong manifest. */
export function queueSprites(loader: Phaser.Loader.LoaderPlugin) {
  const seen = new Set<string>();
  for (const p of Object.values(getManifest().pokemon)) {
    for (const a of Object.values(p.anims)) {
      if (seen.has(a.file)) continue;
      seen.add(a.file);
      loader.spritesheet(sheetKey(a.file), assetUrl(`assets/pmd/${a.file}`), {
        frameWidth: a.frameWidth,
        frameHeight: a.frameHeight,
      });
    }
    for (const file of Object.values(p.portraits)) {
      loader.image(sheetKey(file), assetUrl(`assets/pmd/${file}`));
    }
  }
}

/** Tạo animation Phaser cho mọi Pokémon × animation × hướng. Gọi một lần sau khi nạp xong. */
export function registerAnimations(anims: Phaser.Animations.AnimationManager) {
  for (const [id, p] of Object.entries(getManifest().pokemon) as [SpriteId, PokemonSprites][]) {
    for (const [name, a] of Object.entries(p.anims)) {
      const count = Math.min(a.cols, a.durations.length);
      for (let row = 0; row < a.rows; row++) {
        const key = animKey(id, name, row);
        if (anims.exists(key)) continue;
        anims.create({
          key,
          // frameRate 60 => mỗi khung có sẵn 1/60 giây; cộng thêm (duration - 1)/60 giây
          frameRate: 60,
          repeat: -1,
          frames: Array.from({ length: count }, (_, col) => ({
            key: sheetKey(a.file),
            frame: row * a.cols + col,
            duration: ((a.durations[col] - 1) * 1000) / 60,
          })),
        });
      }
    }
  }
}

const warned = new Set<string>();
function warnOnce(msg: string) {
  if (warned.has(msg)) return;
  warned.add(msg);
  console.warn(msg);
}

/**
 * Phát animation PMD cho một sprite.
 * - Animation chỉ có 1 hàng thì bỏ qua hướng.
 * - Thiếu animation thì dùng Idle và console.warn.
 * - Sprite giữ origin ở tâm khung, nên đổi animation khác cỡ không bị giật vị trí.
 */
export function playAnim(
  sprite: Phaser.GameObjects.Sprite,
  pokemonId: SpriteId,
  animName: string,
  direction: number = DIR.down,
  loop = true,
) {
  const p = spritesOf(pokemonId);
  let name = animName;
  let info = p.anims[name];
  if (!info) {
    warnOnce(`Thiếu animation "${animName}" của ${pokemonId}, dùng Idle`);
    name = 'Idle';
    info = p.anims.Idle;
  }
  const dir = info.rows === 1 ? 0 : (((Math.round(direction) % 8) + 8) % 8) % info.rows;
  const key = animKey(pokemonId, name, dir);
  const cur = sprite.anims.currentAnim;
  if (cur && cur.key === key && sprite.anims.isPlaying && loop) return;
  sprite.setOrigin(0.5, 0.5);
  sprite.play({ key, repeat: loop ? -1 : 0 });
}

/** Tổng thời lượng một vòng animation (ms). */
export function animDurationMs(pokemonId: SpriteId, animName: string): number {
  const info = spritesOf(pokemonId).anims[animName] ?? spritesOf(pokemonId).anims.Idle;
  return (info.durations.reduce((s, d) => s + d, 0) * 1000) / 60;
}

/** Hướng (0–7) theo vector di chuyển trên màn hình (y hướng xuống). */
export function dirFromVector(dx: number, dy: number): number {
  if (dx === 0 && dy === 0) return DIR.down;
  const k = (Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 8) % 8; // 0 = phải, 2 = xuống
  return (2 - k + 8) % 8;
}

/** Đường dẫn ảnh chân dung cho thẻ <img>. Thiếu cảm xúc thì dùng Normal. */
export function portraitUrl(pokemonId: SpriteId, emotion: string): string {
  const p = spritesOf(pokemonId);
  let file = p.portraits[emotion];
  if (!file) {
    warnOnce(`Thiếu chân dung "${emotion}" của ${pokemonId}, dùng Normal`);
    file = p.portraits.Normal;
  }
  return assetUrl(`assets/pmd/${file}`);
}

/** Cỡ khung Idle, dùng để ước lượng thân hình khi bấm chuột. */
export function bodySize(pokemonId: SpriteId): { w: number; h: number } {
  const a = spritesOf(pokemonId).anims.Idle ?? Object.values(spritesOf(pokemonId).anims)[0];
  return { w: a.frameWidth, h: a.frameHeight };
}
