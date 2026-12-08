import { describe, expect, it } from 'vitest';
import { ENCOUNTER_STAGE, ENCOUNTER_UI, overlaps, type Rect } from './encounterLayout';

const ui: [string, Rect][] = Object.entries(ENCOUNTER_UI);
const stage: [string, Rect][] = Object.entries(ENCOUNTER_STAGE);

describe('bố cục màn Làm quen', () => {
  it('mọi khối nằm trong canvas, chừa 6 px cho đáy khối', () => {
    for (const [name, r] of ui) {
      expect(r.x >= 0 && r.y >= 0 && r.x + r.w <= 960 && r.y + r.h <= 534, name).toBe(true);
    }
  });

  it('không khối nào che Pokémon, ụ cỏ, bóng hoặc khối khác', () => {
    for (const [name, r] of ui) {
      for (const [other, o] of [...stage, ...ui]) {
        if (other !== name) expect(overlaps(r, o), `${name} che ${other}`).toBe(false);
      }
    }
  });
});
