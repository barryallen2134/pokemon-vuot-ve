import { describe, expect, it } from 'vitest';
import { mapClasses } from './classMap';
import { TEACHABLE } from '../config/teachable';

describe('mapClasses', () => {
  it('đổi được đúng 6 class của model "Vuốt Pokemon v3", Xoa đầu chỉ dùng phím', () => {
    const names = ['Gãi cằm', 'Cụng tay/cầm bóng', 'Thả bóng', 'Chọc má', 'Ôm má', 'Nghỉ'];
    const m = mapClasses(names, TEACHABLE.classMap);
    expect(m.labels).toEqual(['gai_cam', 'cung_tay', 'xoe_tay', 'choc_ma', 'om_ma', 'khong_lam_gi']);
    expect(m.missing).toEqual(['xoa_dau']);
  });

  it('class đặt đúng tên nhãn thì không cần classMap', () => {
    expect(mapClasses(['xoa_dau', 'khong_lam_gi'], {}).labels).toEqual(['xoa_dau', 'khong_lam_gi']);
  });

  it('không phân biệt cách gõ dấu (NFC/NFD) và khoảng trắng thừa', () => {
    expect(mapClasses([' Gãi cằm '.normalize('NFD')], { 'Gãi cằm': 'gai_cam' }).labels).toEqual(['gai_cam']);
  });

  it('báo rõ class lạ và class trùng nhãn', () => {
    expect(() => mapClasses(['Vẫy tay'], {})).toThrow('"Vẫy tay"');
    expect(() => mapClasses(['A', 'B'], { A: 'om_ma', B: 'om_ma' })).toThrow('om_ma');
  });
});
