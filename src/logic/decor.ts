// Luật quà trang trí: mở khóa theo tim, đặt món vào ô. Hàm thuần, không đụng Phaser hay DOM.
import { DECOR_ITEMS, DECOR_SLOTS, type DecorItem, type DecorSlot } from '../config/decor';
import type { Furniture } from '../config/roomLayout';
import type { PokemonId } from '../config/pokemon';
import { heartCount } from './rules';

/** Món vừa mở khi thân thiết của `from` đổi từ before sang after (chỉ khi tăng qua mốc tim). */
export function newlyUnlocked(from: PokemonId, before: number, after: number): DecorItem[] {
  const h0 = heartCount(before);
  const h1 = heartCount(after);
  return DECOR_ITEMS.filter((d) => d.from === from && d.hearts > h0 && d.hearts <= h1);
}

/** Mọi món đã đủ tim (dùng khi nâng bản lưu cũ lên). */
export function earnedItems(friendship: Partial<Record<PokemonId, number>>): string[] {
  return DECOR_ITEMS.filter((d) => heartCount(friendship[d.from] ?? 0) >= d.hearts).map((d) => d.id);
}

export function fits(item: DecorItem, slot: DecorSlot): boolean {
  return item.fits.includes(slot.kind);
}

/**
 * Đặt món vào ô. Món đã ở ô khác thì chuyển sang ô mới. itemId = null là cất món đang ở ô đó.
 * Trả về bản đồ mới, không sửa bản cũ. Món chưa mở hoặc không hợp ô thì giữ nguyên.
 */
export function place(
  placed: Readonly<Record<string, string>>,
  unlocked: readonly string[],
  slotId: string,
  itemId: string | null,
): Record<string, string> {
  const slot = DECOR_SLOTS.find((s) => s.id === slotId);
  if (!slot) return { ...placed };
  const next = { ...placed };
  if (itemId === null) {
    delete next[slotId];
    return next;
  }
  const item = DECOR_ITEMS.find((d) => d.id === itemId);
  if (!item || !unlocked.includes(itemId) || !fits(item, slot)) return { ...placed };
  for (const [s, i] of Object.entries(next)) if (i === itemId) delete next[s];
  next[slotId] = itemId;
  return next;
}

/** Chân đồ của ô sàn đang có món, để Pokémon đi vòng (cùng kiểu với FURNITURE trong roomLayout). */
export function decorFootprints(placed: Readonly<Record<string, string>>): Furniture[] {
  return DECOR_SLOTS.filter((s) => s.kind === 'floor' && placed[s.id]).map((s) => ({
    x0: s.x - s.w / 2,
    x1: s.x + s.w / 2,
    y0: s.y - s.d,
    y1: s.y,
    h: 0,
  }));
}
