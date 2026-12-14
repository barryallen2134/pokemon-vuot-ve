// Các mảnh giao diện dùng chung: thanh điểm, chân dung, tim, nút tắt tiếng.
import { h } from './dom';
import { iconUrl } from '../sprites/pixelArt';
import { portraitUrl } from '../sprites/pmd';
import { MAX_HEARTS, heartCount } from '../logic/rules';
import { save } from '../state/save';
import { setMuted } from '../audio/sfx';
import { DIFFICULTY_NAMES, getPokemon, type Difficulty, type PokemonId } from '../config/pokemon';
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
 */
export function portrait(id: PokemonId, emotion: string, scale: number) {
  const size = 40 * scale;
  const img = h('img', { class: 'portrait', width: size, height: size, alt: '', draggable: 'false' });
  const canvas = h('canvas', { class: 'portrait pixel', style: { width: `${size}px`, height: `${size}px` } });
  const box = h('span', { class: 'portrait-box' });
  let shown = '';
  const set = (newId: PokemonId, newEmotion: string) => {
    const key = `${newId}|${newEmotion}`;
    if (key === shown) return;
    shown = key;
    if (getPokemon(newId).avatar === 'sprite') {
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

/** Nút bật/tắt tiếng, nhớ trong bản lưu. */
export function muteButton() {
  const b = h('button', { class: 'btn ghost', title: 'Bật/tắt âm thanh' });
  const render = () => (b.textContent = save.muted ? 'Âm: tắt' : 'Âm: bật');
  b.addEventListener('click', () => {
    setMuted(!save.muted);
    render();
  });
  render();
  return b;
}

/** Ảnh icon pixel cho thẻ <img>. */
export function icon(name: Parameters<typeof iconUrl>[0], w: number, h_: number) {
  return h('img', { src: iconUrl(name), width: w, height: h_, alt: '', class: 'pixel', draggable: 'false' });
}
