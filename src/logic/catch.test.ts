import { describe, expect, it } from 'vitest';
import { afterMiss, catchChance, chanceWord, encounterOdds, rollCatch } from './catch';

describe('tỉ lệ bắt', () => {
  it('ở mốc 60 và ở 100 đúng như bảng', () => {
    expect(catchChance(60, 'easy')).toBeCloseTo(0.65);
    expect(catchChance(60, 'medium')).toBeCloseTo(0.5);
    expect(catchChance(60, 'hard')).toBeCloseTo(0.3);
    expect(catchChance(100, 'easy')).toBeCloseTo(1);
    expect(catchChance(100, 'hard')).toBeCloseTo(0.85);
    expect(catchChance(80, 'medium')).toBeCloseTo(0.725);
  });

  it('vuốt ve thêm luôn làm cơ hội tăng, không bao giờ vượt 1', () => {
    for (const d of ['easy', 'medium', 'hard'] as const) {
      let prev = -1;
      for (let t = 0; t <= 100; t += 5) {
        const c = catchChance(t, d);
        expect(c).toBeGreaterThanOrEqual(prev);
        expect(c).toBeLessThanOrEqual(1);
        prev = c;
      }
    }
  });

  it('mỗi lần trượt, lần sau dễ hơn', () => {
    expect(catchChance(55, 'hard', 1)).toBeGreaterThan(catchChance(60, 'hard', 0));
  });

  it('bóng lắc 3 lần khi bắt được, trượt sát thì lắc nhiều hơn trượt xa', () => {
    expect(rollCatch(60, 'medium', 0, () => 0.1)).toEqual({ caught: true, shakes: 3 });
    expect(rollCatch(60, 'medium', 0, () => 0.55)).toEqual({ caught: false, shakes: 3 });
    expect(rollCatch(60, 'medium', 0, () => 0.75)).toEqual({ caught: false, shakes: 2 });
    expect(rollCatch(60, 'medium', 0, () => 0.95)).toEqual({ caught: false, shakes: 1 });
  });

  it('trượt: trừ 5, còn bóng thì ném tiếp ngay, hết bóng thì bỏ chạy', () => {
    expect(afterMiss(60, 2)).toEqual({ trust: 55, next: 'aiming' });
    expect(afterMiss(80, 0)).toEqual({ trust: 75, next: 'escaped' });
    expect(afterMiss(4, 2)).toEqual({ trust: 0, next: 'escaped' });
  });

  it('ném ngay ở mốc 60 với 3 bóng: dễ trên 95%, vừa trên 88%, khó từ 75% đến 88%', () => {
    expect(encounterOdds(60, 'easy')).toBeGreaterThan(0.95);
    expect(encounterOdds(60, 'medium')).toBeGreaterThan(0.88);
    const hard = encounterOdds(60, 'hard');
    expect(hard).toBeGreaterThan(0.75);
    expect(hard).toBeLessThan(0.88);
  });

  it('chữ hiển thị', () => {
    expect(chanceWord(0.3)).toBe('Thấp');
    expect(chanceWord(0.5)).toBe('Vừa');
    expect(chanceWord(0.8)).toBe('Cao');
    expect(chanceWord(0.95)).toBe('Gần như chắc');
  });

  it('Mew: mỗi lần ném tối đa 5%, dù tin tưởng 100 hay đã trượt', () => {
    for (let t = 0; t <= 100; t += 5) {
      for (let m = 0; m <= 2; m++) expect(catchChance(t, 'hard', m, 'mew')).toBeLessThanOrEqual(0.05 + 1e-9);
    }
    expect(catchChance(60, 'hard', 0, 'mew')).toBeCloseTo(0.05);
    expect(catchChance(100, 'hard', 0, 'mew')).toBeCloseTo(0.05);
    expect(catchChance(100, 'hard', 2, 'mew')).toBeCloseTo(0.05);
    // Tin tưởng tụt dưới 60 sau khi trượt thì thấp hơn 5% một chút
    expect(catchChance(50, 'hard', 1, 'mew')).toBeLessThan(0.05);
    // Cả lần gặp, ném 3 bóng từ tin tưởng 100: khoảng 14%
    expect(encounterOdds(100, 'hard', 3, 'mew')).toBeCloseTo(1 - 0.95 ** 3, 3);
  });

  it('con khó khác không bị ảnh hưởng', () => {
    expect(catchChance(60, 'hard', 0, 'gengar')).toBeCloseTo(0.3);
  });
});
