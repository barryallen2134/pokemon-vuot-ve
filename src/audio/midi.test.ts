import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseMidi } from './midi';

const bytes = readFileSync('public/audio/littleroot-town.mid');
const song = parseMidi(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer);

describe('đọc file MIDI Littleroot Town', () => {
  it('có 699 nốt: 525 ở track 1, 174 ở track 2', () => {
    expect(song.notes).toHaveLength(699);
    expect(song.notes.filter((n) => n.track === 1)).toHaveLength(525);
    expect(song.notes.filter((n) => n.track === 2)).toHaveLength(174);
  });

  it('dài từ 105,9 đến 106,05 giây (theo End of Track)', () => {
    expect(song.duration).toBeGreaterThan(105.9);
    expect(song.duration).toBeLessThan(106.05);
  });

  it('nốt thấp nhất 36, cao nhất 93', () => {
    const m = song.notes.map((n) => n.midi);
    expect(Math.min(...m)).toBe(36);
    expect(Math.max(...m)).toBe(93);
  });

  it('nốt đầu bắt đầu trước 0,01 giây, các nốt sắp theo thời gian, độ dài hợp lệ', () => {
    expect(song.notes[0].time).toBeLessThan(0.01);
    for (let i = 1; i < song.notes.length; i++) expect(song.notes[i].time).toBeGreaterThanOrEqual(song.notes[i - 1].time);
    for (const n of song.notes) {
      expect(n.dur).toBeGreaterThanOrEqual(0);
      expect(n.time + n.dur).toBeLessThanOrEqual(song.duration + 1e-9);
      expect(n.vel).toBeGreaterThan(0);
      expect(n.vel).toBeLessThanOrEqual(1);
    }
  });
});
