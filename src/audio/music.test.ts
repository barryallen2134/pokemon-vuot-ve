import { describe, expect, it, vi } from 'vitest';
import type { Song } from './midi';

// music.ts dùng sfx.ts và bản lưu (localStorage); test chỉ cần hàm thuần notesInWindow
vi.mock('./sfx', () => ({ getAudioContext: () => null }));
const { notesInWindow } = await import('./music');

const n = (time: number, midi: number) => ({ time, dur: 0.2, midi, vel: 1, track: 1 });
const song: Song = { duration: 10, notes: [n(0, 60), n(2, 62), n(5, 64), n(9.5, 67)] };

describe('notesInWindow', () => {
  it('khoảng giữa bài: chỉ nốt bắt đầu trong [from, to)', () => {
    const r = notesInWindow(song, 2, 5.5);
    expect(r.map((x) => [x.midi, x.at])).toEqual([[62, 2], [64, 5]]);
  });

  it('không lấy nốt bắt đầu đúng ở cuối khoảng', () => {
    expect(notesInWindow(song, 1, 2)).toEqual([]);
  });

  it('khoảng vắt qua cuối bài: có nốt cuối vòng 1 và nốt đầu vòng 2, thời điểm cộng thêm duration', () => {
    const r = notesInWindow(song, 9, 10.6);
    expect(r.map((x) => [x.midi, x.at])).toEqual([[67, 9.5], [60, 10]]);
  });

  it('ở vòng thứ ba vẫn đúng thời điểm thật', () => {
    const r = notesInWindow(song, 22, 25.5);
    expect(r.map((x) => [x.midi, x.at])).toEqual([[62, 22], [64, 25]]);
  });

  it('khoảng rỗng hoặc ngược thì không có nốt', () => {
    expect(notesInWindow(song, 6, 9)).toEqual([]);
    expect(notesInWindow(song, 5, 5)).toEqual([]);
    expect(notesInWindow(song, 8, 3)).toEqual([]);
    expect(notesInWindow({ duration: 0, notes: [] }, 0, 1)).toEqual([]);
  });
});
