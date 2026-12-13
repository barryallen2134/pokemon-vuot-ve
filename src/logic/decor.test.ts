import { describe, expect, it } from 'vitest';
import { DECOR_ITEMS, DECOR_SLOTS } from '../config/decor';
import { FURNITURE, ROOM_LAYOUT as R, onFurniture, onRug, rugCenter } from '../config/roomLayout';
import { HOME_STAGE, HOME_UI } from '../config/homeLayout';
import { overlaps } from '../config/encounterLayout';
import { POKEMON } from '../config/pokemon';
import { decorFootprints, earnedItems, newlyUnlocked, place } from './decor';

describe('quà trang trí', () => {
  it('mỗi con có đúng một món ở 3 tim và một khung ảnh ở 5 tim', () => {
    for (const p of POKEMON) {
      const mine = DECOR_ITEMS.filter((d) => d.from === p.id);
      expect(mine.map((d) => d.hearts).sort(), p.name).toEqual([3, 5]);
    }
    expect(new Set(DECOR_ITEMS.map((d) => d.id)).size).toBe(DECOR_ITEMS.length);
  });

  it('chỉ mở khi tăng qua mốc tim, mỗi mốc một lần', () => {
    expect(newlyUnlocked('pikachu', 55, 60).map((d) => d.id)).toEqual(['pikachu-qua']);
    expect(newlyUnlocked('pikachu', 60, 65)).toEqual([]);
    expect(newlyUnlocked('pikachu', 95, 100).map((d) => d.id)).toEqual(['pikachu-anh']);
    expect(newlyUnlocked('pikachu', 62, 57)).toEqual([]);
    expect(newlyUnlocked('pikachu', 0, 100).map((d) => d.id)).toEqual(['pikachu-qua', 'pikachu-anh']);
  });

  it('bản lưu cũ: các món đã đủ tim được mở luôn', () => {
    expect(earnedItems({ eevee: 100, mew: 60, gengar: 59 }).sort()).toEqual(['eevee-anh', 'eevee-qua', 'mew-qua']);
  });

  it('đặt, chuyển ô, cất; không đặt món chưa mở hoặc sai loại ô', () => {
    const unlocked = ['pikachu-qua', 'pikachu-anh'];
    let p = place({}, unlocked, 'san-1', 'pikachu-qua');
    expect(p).toEqual({ 'san-1': 'pikachu-qua' });
    p = place(p, unlocked, 'san-2', 'pikachu-qua');
    expect(p).toEqual({ 'san-2': 'pikachu-qua' });
    expect(place(p, unlocked, 'tuong-1', 'pikachu-qua')).toEqual(p);
    expect(place(p, unlocked, 'san-1', 'eevee-qua')).toEqual(p);
    expect(place(p, unlocked, 'ban-1', 'pikachu-anh')).toEqual({ 'san-2': 'pikachu-qua', 'ban-1': 'pikachu-anh' });
    expect(place(p, unlocked, 'san-2', null)).toEqual({});
  });
});

describe('ô đặt đồ trong phòng', () => {
  const floor = DECOR_SLOTS.filter((s) => s.kind === 'floor');
  const all = Object.fromEntries(floor.map((s) => [s.id, 'x']));
  const feet = decorFootprints(all);

  it('ô sàn nằm trong phòng, không đè đồ đạc, thảm hay nhau, cách nhau đủ rộng để đi qua', () => {
    const b = R.bounds;
    feet.forEach((f, i) => {
      const id = floor[i].id;
      expect(f.x0 >= b.left && f.x1 <= b.right && f.y0 >= b.top && f.y1 <= b.bottom, `${id} trong phòng`).toBe(true);
      for (const [x, y] of [[f.x0, f.y0], [f.x1, f.y0], [f.x0, f.y1], [f.x1, f.y1], [(f.x0 + f.x1) / 2, f.y1]]) {
        expect(FURNITURE.some((g) => onFurniture(g, x, y, 8)), `${id} đè đồ đạc`).toBe(false);
        expect(onRug(x, y, 12), `${id} đè thảm`).toBe(false);
      }
      feet.forEach((g, j) => {
        if (j <= i) return;
        const gap = Math.max(g.x0 - f.x1, f.x0 - g.x1, g.y0 - f.y1, f.y0 - g.y1);
        expect(gap, `${id} sát ${floor[j].id}`).toBeGreaterThanOrEqual(40);
      });
    });
  });

  it('đặt đủ đồ thì giữa thảm vẫn trống cho con được chọn', () => {
    const c = rugCenter();
    expect(feet.some((f) => onFurniture(f, c.x, c.y, 40))).toBe(false);
  });

  it('ô tường nằm dưới thanh trên cùng, không đè cửa sổ; đồ đứng trước thảm không che con đang vuốt ve', () => {
    for (const s of DECOR_SLOTS) {
      const top = s.y - (s.kind === 'wall' ? 56 : s.kind === 'table' ? 44 : 64);
      const box = { x: s.x - s.w / 2, y: top, w: s.w, h: s.y - top };
      expect(overlaps(box, HOME_UI.title) || overlaps(box, HOME_UI.menu), `${s.id} bị thanh trên che`).toBe(false);
      if (s.kind === 'wall') {
        const w = R.window;
        expect(overlaps(box, { x: w.x0, y: w.y0, w: w.x1 - w.x0, h: w.y1 - w.y0 }), `${s.id} đè cửa sổ`).toBe(false);
        expect(s.y <= R.wallBottom, `${s.id} trên tường`).toBe(true);
      }
      // Đồ vẽ theo groundY: chỉ đồ đứng gần người xem hơn con được chọn mới có thể che nó
      if (s.kind === 'floor' && s.y > rugCenter().y) {
        expect(overlaps(box, HOME_STAGE.selected), `${s.id} che con đang vuốt ve`).toBe(false);
      }
    }
  });
});
