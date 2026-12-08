import { describe, expect, it } from 'vitest';
import { getPokemon } from '../config/pokemon';
import {
  afterMiss, applyFriendship, applyTrust, canTakeBall, catchChance, friendshipDelta,
  heartCount, reactionTo, rollCatch, trustDelta,
} from './rules';

const eevee = getPokemon('eevee'); // thích om_ma, ghét choc_ma, Dễ
const snorlax = getPokemon('snorlax'); // thích xoa_dau, ghét cung_tay, Vừa
const gengar = getPokemon('gengar'); // Khó

describe('tin tưởng', () => {
  it('thích +20, bình thường +5, ghét −20', () => {
    expect(trustDelta(eevee, 'om_ma')).toBe(20);
    expect(trustDelta(eevee, 'xoa_dau')).toBe(5);
    expect(trustDelta(eevee, 'choc_ma')).toBe(-20);
  });

  it('Snorlax thích chỉ +12', () => {
    expect(trustDelta(snorlax, 'xoa_dau')).toBe(12);
    expect(trustDelta(snorlax, 'cung_tay')).toBe(-20);
  });

  it('giữ trong khoảng 0 đến 100', () => {
    expect(applyTrust(30, -40)).toBe(0);
    expect(applyTrust(95, 20)).toBe(100);
    expect(applyTrust(30, 20)).toBe(50);
  });

  it('từ 60 mới được lấy bóng', () => {
    expect(canTakeBall(59)).toBe(false);
    expect(canTakeBall(60)).toBe(true);
  });

  it('phân loại phản ứng', () => {
    expect(reactionTo(eevee, 'om_ma')).toBe('like');
    expect(reactionTo(eevee, 'choc_ma')).toBe('hate');
    expect(reactionTo(eevee, 'gai_cam')).toBe('neutral');
  });
});

describe('tỉ lệ bắt', () => {
  it('tin tưởng ÷ 100 × hệ số độ khó', () => {
    expect(catchChance(60, 'easy')).toBeCloseTo(0.6);
    expect(catchChance(80, 'medium')).toBeCloseTo(0.68);
    expect(catchChance(100, 'hard')).toBeCloseTo(0.7);
  });

  it('bắt được khi số ngẫu nhiên nhỏ hơn tỉ lệ', () => {
    expect(rollCatch(60, gengar.difficulty, () => 0.41)).toBe(true);
    expect(rollCatch(60, gengar.difficulty, () => 0.43)).toBe(false);
  });
});

describe('ném trượt', () => {
  it('trừ 10 tin tưởng, vẫn trên 60 thì ngắm tiếp', () => {
    expect(afterMiss(80, 2)).toEqual({ trust: 70, next: 'aiming' });
  });

  it('dưới 60 thì phải làm quen lại', () => {
    expect(afterMiss(65, 2)).toEqual({ trust: 55, next: 'petting' });
  });

  it('hết bóng thì bỏ chạy', () => {
    expect(afterMiss(90, 0)).toEqual({ trust: 80, next: 'escaped' });
  });
});

describe('thân thiết', () => {
  it('thích +5, bình thường +2, ghét −3, giữ trong 0–100', () => {
    expect(friendshipDelta('like')).toBe(5);
    expect(friendshipDelta('neutral')).toBe(2);
    expect(friendshipDelta('hate')).toBe(-3);
    expect(applyFriendship(1, -3)).toBe(0);
    expect(applyFriendship(98, 5)).toBe(100);
  });

  it('mỗi 20 điểm là một tim', () => {
    expect(heartCount(0)).toBe(0);
    expect(heartCount(19)).toBe(0);
    expect(heartCount(20)).toBe(1);
    expect(heartCount(100)).toBe(5);
  });
});
