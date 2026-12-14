// Các mảnh giao diện dùng chung: thanh điểm, chân dung, tim, nút tắt tiếng.
import { h } from './dom';
import { iconUrl } from '../sprites/pixelArt';
import { portraitUrl } from '../sprites/pmd';
import { MAX_HEARTS, heartCount } from '../logic/rules';
import { save } from '../state/save';
import { setMuted } from '../audio/sfx';
import { music } from '../audio/music';
import { DIFFICULTY_NAMES, getPokemon, isPokemonId, type Difficulty } from '../config/pokemon';
import type { SpriteId } from '../config/evolution';
import { drawSpriteAvatar } from './spriteAvatar';

/** Chữ độ khó có màu riêng (docs/MAU-DO-KHO.md): <span class="diff diff-easy">Dễ</span>. */
export function difficultyTag(d: Difficulty) {
  const name = DIFFICULTY_NAMES[d];
  return h('span', { class: `diff diff-${d}`, title: `Độ khó: ${name}` }, name);
}

/**
 * Thanh điểm có mốc (ví dụ mức 60 để lấy bóng).
 * goal: 'ball' thì mốc là icon quả bóng (class goal) thay cho vạch.
 */
export function scoreBar(width: number, mark?: number, goal?: 'ball') {
  const fill = h('div', { class: 'fill' });
  const bar = h('div', { class: 'bar', style: { width: `${width}px` } }, fill);
  if (mark !== undefined && goal === 'ball') {
    const g = icon('ball', 24, 24);
    g.classList.add('goal');
    g.style.left = `${mark}%`;
    bar.append(g);
  } else if (mark !== undefined) bar.append(h('div', { class: 'mark', style: { left: `${mark}%` } }));
  return {
    el: bar,
    set(value: number, max = 100, color?: string) {
      fill.style.width = `${Math.max(0, Math.min(100, (value / max) * 100))}%`;
      if (color) fill.style.backgroundColor = color;
    },
  };
}

/**
 * Chân dung 40×40 phóng theo số nguyên. Con có `avatar: 'sprite'` trong pokemon.ts
 * dùng ảnh vẽ từ sprite đi lại kèm icon cảm xúc (xem src/ui/spriteAvatar.ts).
 * `id` có thể là loài gốc hoặc dạng tiến hóa.
 */
export function portrait(id: SpriteId, emotion: string, scale: number) {
  const size = 40 * scale;
  const img = h('img', { class: 'portrait', width: size, height: size, alt: '', draggable: 'false' });
  const canvas = h('canvas', { class: 'portrait pixel', style: { width: `${size}px`, height: `${size}px` } });
  const box = h('span', { class: 'portrait-box' });
  let shown = '';
  const set = (newId: SpriteId, newEmotion: string) => {
    const key = `${newId}|${newEmotion}`;
    if (key === shown) return;
    shown = key;
    if (isPokemonId(newId) && getPokemon(newId).avatar === 'sprite') {
      box.replaceChildren(canvas);
      void drawSpriteAvatar(canvas, newId, newEmotion).catch((err) => console.warn(err));
    } else {
      img.src = portraitUrl(newId, newEmotion);
      box.replaceChildren(img);
    }
  };
  set(id, emotion);
  return { el: box, set };
}

/** Hàng tim thân thiết (5 tim). */
export function hearts(value: number) {
  const n = heartCount(value);
  return h(
    'div',
    { class: 'hearts', title: `Thân thiết ${value}/100` },
    ...Array.from({ length: MAX_HEARTS }, (_, i) =>
      h('img', { src: iconUrl(i < n ? 'heart' : 'heartEmpty'), alt: '', draggable: 'false' }),
    ),
  );
}

type SoundMode = 'all' | 'sfx' | 'off';
const SOUND_LABEL: Record<SoundMode, string> = { all: 'Âm: bật', sfx: 'Âm: tắt nhạc', off: 'Âm: tắt' };
const SOUND_TITLE: Record<SoundMode, string> = {
  all: 'Đang có nhạc và hiệu ứng. Bấm để tắt nhạc',
  sfx: 'Chỉ có hiệu ứng. Bấm để tắt hết',
  off: 'Đang tắt tiếng. Bấm để bật nhạc và hiệu ứng',
};
const soundMode = (): SoundMode => (save.muted ? 'off' : save.music ? 'all' : 'sfx');

/**
 * Nút âm thanh xoay vòng 3 trạng thái, nhớ trong bản lưu (docs/POKEPAT-NHAC.md Bước 4):
 * "Âm: bật" (nhạc + hiệu ứng) -> "Âm: tắt nhạc" (chỉ hiệu ứng) -> "Âm: tắt" -> quay lại.
 */
export function muteButton() {
  const b = h('button', { class: 'btn ghost sound-btn' });
  const render = () => {
    const m = soundMode();
    b.textContent = SOUND_LABEL[m];
    b.title = SOUND_TITLE[m];
  };
  b.addEventListener('click', () => {
    const m = soundMode();
    if (m === 'all') {
      save.setMusic(false);
      music.stop();
    } else if (m === 'sfx') {
      setMuted(true);
    } else {
      setMuted(false);
      save.setMusic(true);
      music.start();
    }
    render();
  });
  render();
  return b;
}

/** Ảnh icon pixel cho thẻ <img>. */
export function icon(name: Parameters<typeof iconUrl>[0], w: number, h_: number) {
  return h('img', { src: iconUrl(name), width: w, height: h_, alt: '', class: 'pixel', draggable: 'false' });
}
