import { describe, expect, it } from 'vitest';
import { GestureEngine } from './engine';
import type { GestureLabel } from './types';

/** Phát nhãn mỗi 100 ms từ `from` đến `to` (ms), giống KeyboardSource. */
function feed(engine: GestureEngine, label: GestureLabel, from: number, to: number, confidence = 1) {
  for (let t = from; t <= to; t += 100) engine.push({ label, confidence, at: t });
}

function petEngine() {
  const engine = new GestureEngine();
  const pets: GestureLabel[] = [];
  engine.onPet = (l) => pets.push(l);
  engine.setMode('pet');
  return { engine, pets };
}

function throwEngine() {
  const engine = new GestureEngine();
  let throws = 0;
  engine.onThrow = () => throws++;
  engine.setMode('throw');
  return { engine, count: () => throws };
}

describe('GestureEngine', () => {
  it('giữ 400 ms thì không tính', () => {
    const { engine, pets } = petEngine();
    feed(engine, 'xoa_dau', 1000, 1400);
    feed(engine, 'khong_lam_gi', 1500, 2000);
    expect(pets).toEqual([]);
  });

  it('giữ 2500 ms thì tính 2 lần', () => {
    const { engine, pets } = petEngine();
    feed(engine, 'gai_cam', 1000, 3500);
    expect(pets).toEqual(['gai_cam', 'gai_cam']);
  });

  it('confidence 0.7 thì không tính', () => {
    const { engine, pets } = petEngine();
    feed(engine, 'om_ma', 1000, 4000, 0.7);
    expect(pets).toEqual([]);
  });

  it('nắm rồi xòe thì ném', () => {
    const { engine, count } = throwEngine();
    feed(engine, 'cung_tay', 1000, 1400);
    feed(engine, 'xoe_tay', 1500, 1800);
    expect(count()).toBe(1);
  });

  it('nắm, chờ 1,5 giây rồi xòe thì không ném', () => {
    const { engine, count } = throwEngine();
    feed(engine, 'cung_tay', 1000, 1300);
    feed(engine, 'khong_lam_gi', 1400, 2800);
    feed(engine, 'xoe_tay', 2900, 3400);
    expect(count()).toBe(0);
  });

  it('chỉ xòe thì không ném', () => {
    const { engine, count } = throwEngine();
    feed(engine, 'xoe_tay', 1000, 3000);
    expect(count()).toBe(0);
  });
});
