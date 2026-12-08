// Các mảnh giao diện dùng chung: thanh điểm, chân dung, tim, nút tắt tiếng.
import { h } from './dom';
import { iconUrl } from '../sprites/pixelArt';
import { portraitUrl } from '../sprites/pmd';
import { MAX_HEARTS, heartCount } from '../logic/rules';
import { save } from '../state/save';
import { setMuted } from '../audio/sfx';
import type { PokemonId } from '../config/pokemon';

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

/** Chân dung PMD 40×40 phóng theo số nguyên. */
export function portrait(id: PokemonId, emotion: string, scale: number) {
  const img = h('img', {
    class: 'portrait',
    src: portraitUrl(id, emotion),
    width: 40 * scale,
    height: 40 * scale,
    alt: '',
    draggable: 'false',
  });
  return {
    el: img,
    set(newId: PokemonId, newEmotion: string) {
      img.src = portraitUrl(newId, newEmotion);
    },
  };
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
