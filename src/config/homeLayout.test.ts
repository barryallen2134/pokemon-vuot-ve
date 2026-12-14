import { describe, expect, it } from 'vitest';
import { HOME_STAGE, HOME_UI } from './homeLayout';
import { overlaps, type Rect } from './encounterLayout';

const ui: [string, Rect][] = Object.entries(HOME_UI);

describe('bố cục màn Ở nhà', () => {
  it('mọi khối nằm trong canvas, chừa 6 px cho đáy khối', () => {
    for (const [name, r] of ui) {
      expect(r.x >= 0 && r.y >= 0 && r.x + r.w <= 960 && r.y + r.h <= 534, name).toBe(true);
    }
  });

  it('khi đang vuốt ve, không khối nào che con được chọn', () => {
    for (const [name, r] of ui) if (name !== 'hint') expect(overlaps(r, HOME_STAGE.selected), name).toBe(false);
  });

  it('các khối không che nhau (gợi ý ở đáy chỉ hiện khi chưa chọn bạn nào)', () => {
    const shownTogether = [['title', 'menu', 'card', 'gesture', 'debug'], ['title', 'menu', 'hint', 'debug']];
    for (const group of shownTogether) {
      for (const a of group) for (const b of group) {
        if (a < b) expect(overlaps(HOME_UI[a as keyof typeof HOME_UI], HOME_UI[b as keyof typeof HOME_UI]), `${a} che ${b}`).toBe(false);
      }
    }
  });
});
