// Tiến hóa theo tim thân thiết (docs/TIEN-HOA.md). Level chính là giai đoạn tiến hóa:
// cấp 1 là dạng gốc, lên cấp 2 khi đủ 3 tim, lên cấp 3 khi đủ 5 tim. Riêng Eevee: 5 tim, chọn 1 trong 8 dạng.
// Dạng cuối của mỗi dòng là cấp tối đa, không tiến hóa nữa. Con không có dòng tiến hóa thì không có nút.
//
// scripts/fetch-assets.mjs đọc mảng FORMS ở đây để tải sprite và chân dung từ PMDCollab,
// nên giữ đúng dạng một dòng mỗi dạng: { id: '...', name: '...', dex: '0000', base: '...', type: '...' }.
import type { PokemonId } from './pokemon';

export type FormId =
  | 'vaporeon' | 'jolteon' | 'flareon' | 'espeon' | 'umbreon' | 'leafeon' | 'glaceon' | 'sylveon'
  | 'golduck' | 'wigglytuff' | 'raichu' | 'charmeleon' | 'charizard' | 'ivysaur' | 'venusaur'
  | 'wartortle' | 'blastoise' | 'togetic' | 'togekiss' | 'prinplup' | 'empoleon' | 'persian';

/** Mọi thứ có sprite riêng: 14 loài gốc và các dạng tiến hóa. */
export type SpriteId = PokemonId | FormId;

export interface FormDef {
  id: FormId;
  name: string;
  dex: string;
  /** Loài gốc trong game (con người chơi đã bắt). */
  base: PokemonId;
  /** Hệ, hiện trong bảng chọn của Eevee. */
  type: string;
}

export const FORMS: readonly FormDef[] = [
  { id: 'vaporeon', name: 'Vaporeon', dex: '0134', base: 'eevee', type: 'Nước' },
  { id: 'jolteon', name: 'Jolteon', dex: '0135', base: 'eevee', type: 'Điện' },
  { id: 'flareon', name: 'Flareon', dex: '0136', base: 'eevee', type: 'Lửa' },
  { id: 'espeon', name: 'Espeon', dex: '0196', base: 'eevee', type: 'Siêu linh' },
  { id: 'umbreon', name: 'Umbreon', dex: '0197', base: 'eevee', type: 'Bóng tối' },
  { id: 'leafeon', name: 'Leafeon', dex: '0470', base: 'eevee', type: 'Cỏ' },
  { id: 'glaceon', name: 'Glaceon', dex: '0471', base: 'eevee', type: 'Băng' },
  { id: 'sylveon', name: 'Sylveon', dex: '0700', base: 'eevee', type: 'Tiên' },
  { id: 'golduck', name: 'Golduck', dex: '0055', base: 'psyduck', type: 'Nước' },
  { id: 'wigglytuff', name: 'Wigglytuff', dex: '0040', base: 'jigglypuff', type: 'Thường, Tiên' },
  { id: 'raichu', name: 'Raichu', dex: '0026', base: 'pikachu', type: 'Điện' },
  { id: 'charmeleon', name: 'Charmeleon', dex: '0005', base: 'charmander', type: 'Lửa' },
  { id: 'charizard', name: 'Charizard', dex: '0006', base: 'charmander', type: 'Lửa, Bay' },
  { id: 'ivysaur', name: 'Ivysaur', dex: '0002', base: 'bulbasaur', type: 'Cỏ, Độc' },
  { id: 'venusaur', name: 'Venusaur', dex: '0003', base: 'bulbasaur', type: 'Cỏ, Độc' },
  { id: 'wartortle', name: 'Wartortle', dex: '0008', base: 'squirtle', type: 'Nước' },
  { id: 'blastoise', name: 'Blastoise', dex: '0009', base: 'squirtle', type: 'Nước' },
  { id: 'togetic', name: 'Togetic', dex: '0176', base: 'togepi', type: 'Tiên, Bay' },
  { id: 'togekiss', name: 'Togekiss', dex: '0468', base: 'togepi', type: 'Tiên, Bay' },
  { id: 'prinplup', name: 'Prinplup', dex: '0394', base: 'piplup', type: 'Nước' },
  { id: 'empoleon', name: 'Empoleon', dex: '0395', base: 'piplup', type: 'Nước, Thép' },
  { id: 'persian', name: 'Persian', dex: '0053', base: 'meowth', type: 'Thường' },
];

export const FORM_IDS: readonly FormId[] = FORMS.map((f) => f.id);

export function isFormId(v: unknown): v is FormId {
  return typeof v === 'string' && (FORM_IDS as readonly string[]).includes(v);
}

export function getForm(id: FormId): FormDef {
  const f = FORMS.find((x) => x.id === id);
  if (!f) throw new Error(`Không có dạng ${id}`);
  return f;
}

export interface EvolutionRule {
  /** Số tim cần (1 tim = BALANCE.friendship.perHeart điểm thân thiết). */
  requiredHearts: 3 | 5;
  /** single: một dạng tiếp theo; choice: người chơi chọn một trong targets. */
  method: 'single' | 'choice';
  targets: readonly FormId[];
}

/** Mốc tim của từng bậc (docs/TIEN-HOA.md): lên cấp 2 ở 3 tim, lên cấp 3 ở 5 tim. */
export const HEARTS_FOR_LEVEL = { 2: 3, 3: 5 } as const;

/** Khóa là dạng hiện tại. Snorlax, Gengar, Mimikyu, Mew không có dòng tiến hóa. */
export const EVOLUTION_RULES: Partial<Record<SpriteId, EvolutionRule>> = {
  eevee: {
    requiredHearts: 5,
    method: 'choice',
    targets: ['vaporeon', 'jolteon', 'flareon', 'espeon', 'umbreon', 'leafeon', 'glaceon', 'sylveon'],
  },
  psyduck: { requiredHearts: 3, method: 'single', targets: ['golduck'] },
  jigglypuff: { requiredHearts: 3, method: 'single', targets: ['wigglytuff'] },
  pikachu: { requiredHearts: 3, method: 'single', targets: ['raichu'] },
  charmander: { requiredHearts: 3, method: 'single', targets: ['charmeleon'] },
  charmeleon: { requiredHearts: 5, method: 'single', targets: ['charizard'] },
  bulbasaur: { requiredHearts: 3, method: 'single', targets: ['ivysaur'] },
  ivysaur: { requiredHearts: 5, method: 'single', targets: ['venusaur'] },
  squirtle: { requiredHearts: 3, method: 'single', targets: ['wartortle'] },
  wartortle: { requiredHearts: 5, method: 'single', targets: ['blastoise'] },
  togepi: { requiredHearts: 3, method: 'single', targets: ['togetic'] },
  togetic: { requiredHearts: 5, method: 'single', targets: ['togekiss'] },
  piplup: { requiredHearts: 3, method: 'single', targets: ['prinplup'] },
  prinplup: { requiredHearts: 5, method: 'single', targets: ['empoleon'] },
  meowth: { requiredHearts: 3, method: 'single', targets: ['persian'] },
};
