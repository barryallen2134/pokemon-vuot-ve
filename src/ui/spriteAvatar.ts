// Ảnh đại diện vẽ từ sprite đi lại, cho Pokémon có chân dung PMD bị cắt mất phần nhận diện.
// Ví dụ Mimikyu: chân dung PMD chỉ thấy tấm vải và đôi mắt thật, mất cái đầu giả Pikachu.
// Ảnh 40×40 điểm như chân dung, nên phóng cùng tỉ lệ với các chân dung khác.
import type { PokemonId } from '../config/pokemon';
import { PALETTE } from '../config/palette';
import { spritesOf } from '../sprites/pmd';
import { ICONS, iconUrl, type IconName } from '../sprites/pixelArt';
import { assetUrl } from './dom';

const SIZE = 40;

/** Cảm xúc của chân dung -> icon nhỏ ở góc, thay cho nét mặt. */
const BADGE: Record<string, IconName | undefined> = {
  Happy: 'heart', Joyous: 'heart', Inspired: 'star', Determined: 'star', Surprised: 'star',
  Angry: 'anger', Shouting: 'anger',
  Worried: 'sweat', Sad: 'sweat', Crying: 'sweat', 'Teary-Eyed': 'sweat', Sigh: 'sweat',
  Pain: 'sweat', Stunned: 'sweat', Dizzy: 'sweat',
};

const images = new Map<string, Promise<HTMLImageElement>>();
function loadImage(url: string): Promise<HTMLImageElement> {
  let p = images.get(url);
  if (!p) {
    p = new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`Không tải được ${url}`));
      img.src = url;
    });
    images.set(url, p);
  }
  return p;
}

/** Khung đầu tiên của Idle, hướng xuống, cắt sát hình. Dùng cả cho khung ảnh trang trí. */
export const frames = new Map<PokemonId, Promise<HTMLCanvasElement>>();
export function idleFrame(id: PokemonId): Promise<HTMLCanvasElement> {
  let p = frames.get(id);
  if (!p) {
    p = (async () => {
      const a = spritesOf(id).anims.Idle;
      const img = await loadImage(assetUrl(`assets/pmd/${a.file}`));
      const c = document.createElement('canvas');
      c.width = a.frameWidth;
      c.height = a.frameHeight;
      const ctx = c.getContext('2d')!;
      ctx.drawImage(img, 0, 0, a.frameWidth, a.frameHeight, 0, 0, a.frameWidth, a.frameHeight);
      const data = ctx.getImageData(0, 0, c.width, c.height).data;
      let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
      for (let y = 0; y < c.height; y++) {
        for (let x = 0; x < c.width; x++) {
          if (data[(y * c.width + x) * 4 + 3] === 0) continue;
          x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
        }
      }
      const out = document.createElement('canvas');
      out.width = x1 - x0 + 1;
      out.height = y1 - y0 + 1;
      out.getContext('2d')!.drawImage(c, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
      return out;
    })();
    frames.set(id, p);
  }
  return p;
}

/** Vẽ ảnh đại diện vào canvas 40×40: nền nhạt, hình phóng 2 lần ở giữa, icon cảm xúc ở góc trên phải. */
export async function drawSpriteAvatar(canvas: HTMLCanvasElement, id: PokemonId, emotion: string) {
  canvas.width = SIZE;
  canvas.height = SIZE;
  const body = await idleFrame(id);
  const badge = BADGE[emotion];
  const icon = badge ? await loadImage(iconUrl(badge)) : null;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = PALETTE.skyHorizon;
  ctx.fillRect(0, 0, SIZE, SIZE);
  // Phóng 2 lần nếu vừa bề ngang, đầu cách mép trên 3 điểm, phần dưới thân bị cắt như ảnh chân dung
  const k = body.width * 2 <= SIZE - 2 ? 2 : 1;
  const w = body.width * k;
  const h = body.height * k;
  const y = k === 2 ? 3 : SIZE - 2 - Math.min(h, SIZE - 2);
  ctx.drawImage(body, Math.floor((SIZE - w) / 2), y, w, h);
  if (icon && badge) {
    const iw = ICONS[badge].rows[0].length;
    ctx.drawImage(icon, SIZE - iw - 1, 1);
  }
}
