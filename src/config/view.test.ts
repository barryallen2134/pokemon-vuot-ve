import { describe, expect, it } from 'vitest';
import { depthScale, shadowFor, spriteY } from './view';

describe('depthScale', () => {
  it('chia ba dải xa, giữa, gần theo groundY', () => {
    expect(depthScale(235)).toBe(3);
    expect(depthScale(300)).toBe(4);
    expect(depthScale(400)).toBe(5);
  });

  it('đang cỡ 3 ở 305 vẫn là 3 (chưa qua vùng đệm)', () => {
    expect(depthScale(305, 3)).toBe(3);
  });

  it('đang cỡ 3 ở 312 thì thành 4', () => {
    expect(depthScale(312, 3)).toBe(4);
  });

  it('dao động quanh 300 trong khoảng 8 px không đổi cỡ', () => {
    for (const start of [3, 4]) {
      let scale = start;
      for (let i = 0; i < 40; i++) {
        const y = 300 + (i % 2 === 0 ? -4 : 4) + (i % 3) - 1; // từ 295 tới 305
        scale = depthScale(y, scale);
        expect(scale).toBe(start);
      }
    }
  });

  it('cỡ phóng luôn là số nguyên', () => {
    for (let y = 200; y <= 540; y += 7) expect(Number.isInteger(depthScale(y))).toBe(true);
  });
});

describe('spriteY và shadowFor', () => {
  it('chân chạm đất ở dưới tâm khung 4 px nhân cỡ phóng', () => {
    expect(spriteY(400, 5)).toBe(380);
    expect(spriteY(400, 5, 30)).toBe(350);
  });

  it('bóng nhỏ và nhạt dần khi bay cao', () => {
    const ground = shadowFor(4);
    const high = shadowFor(4, 60);
    expect(high.width).toBeLessThan(ground.width);
    expect(high.alpha).toBeLessThan(ground.alpha);
    expect(ground.alpha).toBeCloseTo(0.28);
  });
});
