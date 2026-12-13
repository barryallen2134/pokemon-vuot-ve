// Đổi tên class của model Teachable Machine sang nhãn trong game.
import { LABELS } from './types';
import type { GestureLabel } from './types';

export interface ClassMapping {
  /** Nhãn game của từng class, theo đúng thứ tự class trong model. */
  labels: GestureLabel[];
  /** Nhãn game không có class nào trong model: chỉ dùng được bằng phím. */
  missing: GestureLabel[];
}

const isLabel = (name: string): name is GestureLabel => (LABELS as readonly string[]).includes(name);

/** Báo lỗi nếu có class không biết đổi sang nhãn nào, hoặc hai class trùng một nhãn. */
export function mapClasses(classNames: readonly string[], classMap: Readonly<Record<string, GestureLabel>>): ClassMapping {
  const norm = (s: string) => s.normalize('NFC').trim();
  const map = new Map(Object.entries(classMap).map(([k, v]) => [norm(k), v]));
  const unknown: string[] = [];
  const labels = classNames.map((name) => {
    const label = map.get(norm(name)) ?? (isLabel(norm(name)) ? (norm(name) as GestureLabel) : undefined);
    if (!label) unknown.push(name);
    return label as GestureLabel;
  });
  if (unknown.length) {
    throw new Error(`class "${unknown.join('", "')}" chưa có trong classMap của src/config/teachable.ts`);
  }
  const dup = labels.filter((l, i) => labels.indexOf(l) !== i);
  if (dup.length) throw new Error(`nhiều class cùng đổi thành ${[...new Set(dup)].join(', ')}`);
  return { labels, missing: LABELS.filter((l) => !labels.includes(l)) };
}
