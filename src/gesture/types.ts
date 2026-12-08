// src/gesture/types.ts
export const LABELS = [
  'xoa_dau', 'gai_cam', 'choc_ma', 'om_ma',
  'cung_tay', 'xoe_tay', 'khong_lam_gi',
] as const;
export type GestureLabel = (typeof LABELS)[number];

export interface Prediction {
  label: GestureLabel;
  confidence: number; // 0 đến 1
  at: number;         // performance.now()
}

export interface GestureSource {
  start(onPrediction: (p: Prediction) => void): Promise<void>;
  stop(): void;
}
