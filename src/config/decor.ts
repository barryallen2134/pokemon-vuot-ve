// Quà trang trí nhà: mỗi Pokémon tặng một món ở 3 tim và một khung ảnh ở 5 tim.
// Vị trí đặt đồ cố định (ô), tọa độ canvas 960×540 như roomLayout.ts.
import { POKEMON_IDS, getPokemon, type PokemonId } from './pokemon';

/** floor: đặt trên sàn (Pokémon phải đi vòng). wall: treo tường. table: để trên mặt bàn. */
export type SlotKind = 'floor' | 'wall' | 'table';

export interface DecorItem {
  id: string;
  name: string;
  /** Pokémon tặng món này. */
  from: PokemonId;
  /** Số tim cần có với Pokémon đó. */
  hearts: 3 | 5;
  fits: readonly SlotKind[];
}

/** Món quà riêng của từng con ở 3 tim. Đồ vật chung chung, không dùng hình nhân vật. */
export const GIFT_NAMES: Record<PokemonId, string> = {
  eevee: 'Gối tròn lông xù',
  psyduck: 'Phao vịt vàng',
  jigglypuff: 'Micro hồng',
  pikachu: 'Đèn tia sét',
  charmander: 'Lò sưởi mini',
  snorlax: 'Ghế lười khổng lồ',
  gengar: 'Đèn lồng tím',
  bulbasaur: 'Chậu cây lá to',
  squirtle: 'Bể cá nhỏ',
  togepi: 'Đèn ngủ quả trứng',
  piplup: 'Quả cầu tuyết',
  meowth: 'Hũ đồng xu',
  mimikyu: 'Lều chăn nhỏ',
  mew: 'Chùm bóng bay hồng',
};

export const DECOR_ITEMS: readonly DecorItem[] = [
  ...POKEMON_IDS.map((id) => ({ id: `${id}-qua`, name: GIFT_NAMES[id], from: id, hearts: 3 as const, fits: ['floor'] as const })),
  ...POKEMON_IDS.map((id) => ({ id: `${id}-anh`, name: `Ảnh ${getPokemon(id).name}`, from: id, hearts: 5 as const, fits: ['wall', 'table'] as const })),
];

/**
 * Ô đặt đồ. (x, y): điểm giữa mép dưới của món đồ (với ô sàn, y là groundY).
 * w: bề ngang tối đa của món đồ. d: chiều sâu chân đồ trên sàn (chỉ ô sàn, dùng để Pokémon đi vòng).
 */
export interface DecorSlot {
  id: string;
  kind: SlotKind;
  x: number;
  y: number;
  w: number;
  d: number;
}

export const DECOR_SLOTS: readonly DecorSlot[] = [
  { id: 'tuong-1', kind: 'wall', x: 424, y: 140, w: 56, d: 0 },
  { id: 'tuong-2', kind: 'wall', x: 504, y: 140, w: 56, d: 0 },
  { id: 'ban-1', kind: 'table', x: 144, y: 322, w: 44, d: 0 },
  { id: 'ban-2', kind: 'table', x: 200, y: 322, w: 44, d: 0 },
  { id: 'san-1', kind: 'floor', x: 440, y: 248, w: 56, d: 20 },
  { id: 'san-2', kind: 'floor', x: 612, y: 250, w: 56, d: 20 },
  { id: 'san-3', kind: 'floor', x: 716, y: 350, w: 56, d: 20 },
  { id: 'san-4', kind: 'floor', x: 860, y: 362, w: 56, d: 20 },
  { id: 'san-5', kind: 'floor', x: 760, y: 488, w: 56, d: 20 },
  { id: 'san-6', kind: 'floor', x: 316, y: 480, w: 56, d: 20 },
];

export function getDecor(id: string): DecorItem | undefined {
  return DECOR_ITEMS.find((d) => d.id === id);
}

export function getSlot(id: string): DecorSlot | undefined {
  return DECOR_SLOTS.find((s) => s.id === id);
}
