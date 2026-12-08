import { describe, expect, it } from 'vitest';
import { POKEMON } from '../config/pokemon';
import { SAVE_VERSION, sanitizeSave } from './saveData';

const OLD7 = ['eevee', 'psyduck', 'jigglypuff', 'pikachu', 'charmander', 'snorlax', 'gengar'];

describe('bản lưu', () => {
  it('bản v1 đủ 7 con: giữ con đã bắt và thân thiết, thành 7/14, phòng 6 con, chưa chúc mừng', () => {
    const v1 = {
      version: 1,
      caught: OLD7,
      friendship: { eevee: 40, gengar: 100, snorlax: 7 },
      muted: true,
      congratsShown: true,
    };
    const s = sanitizeSave(v1);
    expect(s.version).toBe(SAVE_VERSION);
    expect(s.caught).toEqual(OLD7);
    expect(s.caught.length).toBeLessThan(POKEMON.length);
    expect(s.friendship).toEqual({ eevee: 40, gengar: 100, snorlax: 7 });
    expect(s.room).toHaveLength(6);
    for (const id of s.room) expect(OLD7).toContain(id);
    expect(s.muted).toBe(true);
    expect(s.congratsShown).toBe(false);
  });

  it('bản v1 ít con: cả phòng là các con đã bắt', () => {
    const s = sanitizeSave({ version: 1, caught: ['pikachu', 'eevee'], friendship: {} });
    expect(new Set(s.room)).toEqual(new Set(['pikachu', 'eevee']));
  });

  it('bản v2: phòng chỉ giữ con đã bắt, không trùng, tối đa 6', () => {
    const s = sanitizeSave({
      version: SAVE_VERSION,
      caught: ['eevee', 'pikachu', 'mew', 'togepi', 'piplup', 'meowth', 'squirtle', 'gengar'],
      friendship: {},
      room: ['mew', 'mew', 'snorlax', 'eevee', 'pikachu', 'togepi', 'piplup', 'meowth', 'squirtle', 'xyz'],
      congratsShown: true,
    });
    expect(s.room).toEqual(['mew', 'eevee', 'pikachu', 'togepi', 'piplup', 'meowth']);
    expect(s.congratsShown).toBe(true);
  });

  it('bỏ id lạ, chặn điểm thân thiết trong 0–100', () => {
    const s = sanitizeSave({ version: 1, caught: ['eevee', 'missingno', 'eevee'], friendship: { eevee: 999, pikachu: -5, foo: 3 } });
    expect(s.caught).toEqual(['eevee']);
    expect(s.friendship).toEqual({ eevee: 100, pikachu: 0 });
  });

  it('dữ liệu hỏng hoặc phiên bản lạ thì bắt đầu mới', () => {
    for (const raw of [null, 'abc', 42, { version: 99, caught: ['eevee'] }]) {
      const s = sanitizeSave(raw);
      expect(s.caught).toEqual([]);
      expect(s.room).toEqual([]);
      expect(s.version).toBe(SAVE_VERSION);
    }
  });
});
