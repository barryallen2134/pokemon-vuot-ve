// src/gesture/engine.ts
import type { GestureLabel, Prediction } from './types';

export const TUNING = {
  threshold: 0.85,    // độ tin cậy tối thiểu
  petHoldMs: 500,     // giữ bao lâu mới tính là vuốt ve
  petCooldownMs: 1500,
  throwHoldMs: 200,   // ném cần nhanh hơn vuốt ve
  throwWindowMs: 1000, // từ lúc nắm tay đến lúc xòe tay
};

export class GestureEngine {
  onPet: (label: GestureLabel) => void = () => {};
  onThrow: () => void = () => {};
  private mode: 'pet' | 'throw' = 'pet';
  private current: GestureLabel = 'khong_lam_gi';
  private since = 0;
  private lastPetAt = -Infinity;
  private lastFistAt = -Infinity;

  setMode(mode: 'pet' | 'throw') {
    this.mode = mode;
    this.current = 'khong_lam_gi';
    this.lastFistAt = -Infinity;
  }

  push(p: Prediction) {
    const label = p.confidence >= TUNING.threshold ? p.label : 'khong_lam_gi';
    if (label !== this.current) {
      this.current = label;
      this.since = p.at;
    }
    const held = p.at - this.since;
    if (this.mode === 'pet') this.checkPet(label, held, p.at);
    else this.checkThrow(label, held, p.at);
  }

  private checkPet(label: GestureLabel, held: number, at: number) {
    if (label === 'khong_lam_gi' || label === 'xoe_tay') return;
    if (held < TUNING.petHoldMs) return;
    if (at - this.lastPetAt < TUNING.petCooldownMs) return;
    this.lastPetAt = at;
    this.onPet(label);
  }

  private checkThrow(label: GestureLabel, held: number, at: number) {
    if (held < TUNING.throwHoldMs) return;
    if (label === 'cung_tay') this.lastFistAt = at;
    if (label === 'xoe_tay' && this.since - this.lastFistAt <= TUNING.throwWindowMs) {
      this.lastFistAt = -Infinity;
      this.onThrow();
    }
  }
}
