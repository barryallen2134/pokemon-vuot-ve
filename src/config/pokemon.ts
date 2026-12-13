// Dữ liệu 14 Pokémon: 7 con trong docs/SPEC.md và 7 con mới trong docs/UPGRADE.md mục 2.
// Đây là nguồn chung duy nhất: scripts/fetch-assets.mjs đọc file này để biết cần tải chân dung
// và animation nào, nên giữ đúng dạng: dex: '0133', các cặp ['TênChânDung', 'TênAnimation']
// và meadowAnims: ['TênAnimation'] (animation chỉ dùng ngoài đồng cỏ).
import type { GestureLabel } from '../gesture/types';

export type PokemonId =
  | 'eevee' | 'psyduck' | 'jigglypuff' | 'pikachu' | 'charmander' | 'snorlax' | 'gengar'
  | 'bulbasaur' | 'squirtle' | 'togepi' | 'piplup' | 'meowth' | 'mimikyu' | 'mew';

export type Difficulty = 'easy' | 'medium' | 'hard';

/** Cách di chuyển ngoài đồng cỏ (cột "Ngoài đồng cỏ" trong SPEC và UPGRADE). */
export type MeadowBehavior =
  | 'hide' | 'slow' | 'bounce' | 'dash' | 'patrol' | 'sleep' | 'phase'
  | 'sunbathe' | 'pond' | 'follow' | 'strut' | 'sparkle' | 'shy' | 'fly';

/** 4 động tác vuốt ve (không tính xoe_tay và khong_lam_gi). */
export type PetLabel = Exclude<GestureLabel, 'xoe_tay' | 'khong_lam_gi'>;
export const PET_LABELS: readonly PetLabel[] = ['gai_cam', 'choc_ma', 'om_ma', 'cung_tay'];

/** [chân dung, animation], đúng tên file trên PMDCollab. */
export type Expression = readonly [portrait: string, anim: string];

export interface PokemonDef {
  id: PokemonId;
  name: string;
  dex: string;
  personality: string;
  likes: PetLabel;
  hates: PetLabel;
  meadow: MeadowBehavior;
  meadowNote: string;
  difficulty: Difficulty;
  /** Animation thêm chỉ dùng ngoài đồng cỏ (để scripts/fetch-assets.mjs tải về). */
  meadowAnims?: readonly string[];
  /** Biểu cảm khi không có động tác. */
  idle: Expression;
  /** 'sprite': ảnh đại diện vẽ từ sprite đi lại, vì chân dung PMD cắt mất phần dễ nhận ra. */
  avatar?: 'sprite';
  expressions: Record<PetLabel, Expression>;
}

export const POKEMON: readonly PokemonDef[] = [
  {
    id: 'eevee',
    name: 'Eevee',
    dex: '0133',
    personality: 'Nhút nhát, quấn người',
    likes: 'om_ma',
    hates: 'choc_ma',
    meadow: 'hide',
    meadowNote: 'Nấp sau bụi cỏ, ló ra',
    difficulty: 'easy',
    idle: ['Normal', 'Idle'],
    expressions: {
      gai_cam: ['Joyous', 'Laying'],
      choc_ma: ['Angry', 'Rotate'],
      om_ma: ['Inspired', 'Hop'],
      cung_tay: ['Worried', 'LookUp'],
    },
  },
  {
    id: 'psyduck',
    name: 'Psyduck',
    dex: '0054',
    personality: 'Ngơ ngác',
    likes: 'choc_ma',
    hates: 'om_ma',
    meadow: 'slow',
    meadowNote: 'Đứng yên, phản ứng trễ 1 giây',
    difficulty: 'easy',
    idle: ['Normal', 'Idle'],
    expressions: {
      gai_cam: ['Stunned', 'Idle'],
      choc_ma: ['Happy', 'Pose'],
      om_ma: ['Dizzy', 'Rotate'],
      cung_tay: ['Determined', 'Charge'],
    },
  },
  {
    id: 'jigglypuff',
    name: 'Jigglypuff',
    dex: '0039',
    personality: 'Điệu, hay dỗi',
    likes: 'choc_ma',
    hates: 'gai_cam',
    meadow: 'bounce',
    meadowNote: 'Nhảy tưng tưng một chỗ',
    difficulty: 'easy',
    idle: ['Normal', 'Idle'],
    expressions: {
      gai_cam: ['Angry', 'Withdraw'],
      choc_ma: ['Joyous', 'Hop'],
      om_ma: ['Inspired', 'Rotate'],
      cung_tay: ['Surprised', 'TumbleBack'],
    },
  },
  {
    id: 'pikachu',
    name: 'Pikachu',
    dex: '0025',
    personality: 'Năng động',
    likes: 'gai_cam',
    hates: 'choc_ma',
    meadow: 'dash',
    meadowNote: 'Chạy nhanh, đổi hướng liên tục',
    difficulty: 'medium',
    idle: ['Normal', 'Idle'],
    expressions: {
      gai_cam: ['Happy', 'Nod'],
      choc_ma: ['Surprised', 'Shock'],
      om_ma: ['Teary-Eyed', 'Sit'],
      cung_tay: ['Determined', 'Charge'],
    },
  },
  {
    id: 'charmander',
    name: 'Charmander',
    dex: '0004',
    personality: 'Háo thắng',
    likes: 'cung_tay',
    hates: 'gai_cam',
    meadow: 'patrol',
    meadowNote: 'Đi tuần qua lại',
    difficulty: 'medium',
    idle: ['Normal', 'Idle'],
    expressions: {
      gai_cam: ['Angry', 'Rotate'],
      choc_ma: ['Shouting', 'Attack'],
      om_ma: ['Teary-Eyed', 'Sit'],
      cung_tay: ['Joyous', 'Hop'],
    },
  },
  {
    id: 'snorlax',
    name: 'Snorlax',
    dex: '0143',
    personality: 'Lười',
    likes: 'gai_cam',
    hates: 'cung_tay',
    meadow: 'sleep',
    meadowNote: 'Ngủ chắn giữa đường',
    difficulty: 'medium',
    idle: ['Normal', 'Sleep'],
    expressions: {
      gai_cam: ['Joyous', 'Sleep'],
      choc_ma: ['Stunned', 'Idle'],
      om_ma: ['Sigh', 'Idle'],
      cung_tay: ['Angry', 'Stomp'],
    },
  },
  {
    id: 'gengar',
    name: 'Gengar',
    dex: '0094',
    personality: 'Tinh nghịch',
    likes: 'cung_tay',
    hates: 'om_ma',
    meadow: 'phase',
    meadowNote: 'Hiện 4 giây, ẩn 2 giây',
    difficulty: 'hard',
    idle: ['Normal', 'Idle'],
    expressions: {
      gai_cam: ['Happy', 'Nod'],
      choc_ma: ['Determined', 'Swing'],
      om_ma: ['Worried', 'Sink'],
      cung_tay: ['Joyous', 'Hop'],
    },
  },
  // ----- 7 con mới (docs/UPGRADE.md mục 2) -----
  {
    id: 'bulbasaur',
    name: 'Bulbasaur',
    dex: '0001',
    personality: 'Hiền, thích phơi nắng',
    likes: 'gai_cam',
    hates: 'cung_tay',
    meadow: 'sunbathe',
    meadowNote: 'Ngồi sưởi nắng, thỉnh thoảng đi chậm',
    difficulty: 'easy',
    meadowAnims: ['Sit'],
    idle: ['Normal', 'Idle'],
    expressions: {
      gai_cam: ['Joyous', 'Hop'],
      choc_ma: ['Surprised', 'Shake'],
      om_ma: ['Inspired', 'Sit'],
      cung_tay: ['Worried', 'Cringe'],
    },
  },
  {
    id: 'squirtle',
    name: 'Squirtle',
    dex: '0007',
    personality: 'Nghịch, thích thể hiện',
    likes: 'cung_tay',
    hates: 'om_ma',
    meadow: 'pond',
    meadowNote: 'Đi quanh bờ ao',
    difficulty: 'easy',
    idle: ['Normal', 'Idle'],
    expressions: {
      gai_cam: ['Inspired', 'LookUp'],
      choc_ma: ['Angry', 'Rotate'],
      om_ma: ['Worried', 'Withdraw'],
      cung_tay: ['Joyous', 'Pose'],
    },
  },
  {
    id: 'togepi',
    name: 'Togepi',
    dex: '0175',
    personality: 'Em bé, mau khóc',
    likes: 'om_ma',
    hates: 'cung_tay',
    meadow: 'follow',
    meadowNote: 'Lạch bạch đi theo con gần nhất',
    difficulty: 'easy',
    idle: ['Normal', 'Idle'],
    expressions: {
      gai_cam: ['Inspired', 'Appeal'],
      choc_ma: ['Surprised', 'Hop'],
      om_ma: ['Joyous', 'Dance'],
      cung_tay: ['Crying', 'Hurt'],
    },
  },
  {
    id: 'piplup',
    name: 'Piplup',
    dex: '0393',
    personality: 'Kiêu hãnh',
    likes: 'om_ma',
    hates: 'choc_ma',
    meadow: 'strut',
    meadowNote: 'Đi oai vệ, lâu lâu dừng tạo dáng',
    difficulty: 'medium',
    meadowAnims: ['Pose'],
    idle: ['Normal', 'Idle'],
    expressions: {
      gai_cam: ['Happy', 'Nod'],
      choc_ma: ['Angry', 'Attack'],
      om_ma: ['Joyous', 'Pose'],
      cung_tay: ['Determined', 'Charge'],
    },
  },
  {
    id: 'meowth',
    name: 'Meowth',
    dex: '0052',
    personality: 'Tinh ranh, mê đồ lấp lánh',
    likes: 'gai_cam',
    hates: 'om_ma',
    meadow: 'sparkle',
    meadowNote: 'Chạy đến các điểm lấp lánh trên cỏ',
    difficulty: 'medium',
    idle: ['Normal', 'Idle'],
    expressions: {
      gai_cam: ['Joyous', 'Laying'],
      choc_ma: ['Surprised', 'Hop'],
      om_ma: ['Angry', 'Swing'],
      cung_tay: ['Determined', 'MultiStrike'],
    },
  },
  {
    id: 'mimikyu',
    name: 'Mimikyu',
    dex: '0778',
    personality: 'Cô đơn, muốn được ôm',
    likes: 'om_ma',
    hates: 'choc_ma',
    meadow: 'shy',
    meadowNote: 'Đứng dưới bóng cây, lùi lại khi chuột đến gần',
    difficulty: 'medium',
    avatar: 'sprite',
    idle: ['Normal', 'Idle'],
    expressions: {
      gai_cam: ['Stunned', 'Idle'],
      choc_ma: ['Angry', 'Strike'],
      om_ma: ['Joyous', 'Hop'],
      cung_tay: ['Determined', 'Charge'],
    },
  },
  {
    id: 'mew',
    name: 'Mew',
    dex: '0151',
    personality: 'Ham chơi, bí ẩn',
    likes: 'choc_ma',
    hates: 'gai_cam',
    meadow: 'fly',
    meadowNote: 'Bay lượn hình số 8',
    difficulty: 'hard',
    meadowAnims: ['Float'],
    idle: ['Normal', 'Idle'],
    expressions: {
      gai_cam: ['Angry', 'Cringe'],
      choc_ma: ['Joyous', 'Twirl'],
      om_ma: ['Inspired', 'Float'],
      cung_tay: ['Surprised', 'TumbleBack'],
    },
  },
];

export const POKEMON_IDS: readonly PokemonId[] = POKEMON.map((p) => p.id);

const BY_ID = new Map<PokemonId, PokemonDef>(POKEMON.map((p) => [p.id, p]));

export function getPokemon(id: PokemonId): PokemonDef {
  const p = BY_ID.get(id);
  if (!p) throw new Error(`Không có Pokémon "${id}"`);
  return p;
}

export function isPokemonId(v: unknown): v is PokemonId {
  return typeof v === 'string' && BY_ID.has(v as PokemonId);
}

/** Biểu cảm cho một động tác; động tác không phải vuốt ve thì trả về biểu cảm bình thường. */
export function expressionFor(p: PokemonDef, label: GestureLabel): Expression {
  return (PET_LABELS as readonly string[]).includes(label)
    ? p.expressions[label as PetLabel]
    : p.idle;
}

export const LABEL_NAMES: Record<GestureLabel, string> = {
  gai_cam: 'Gãi cằm',
  choc_ma: 'Chọc má',
  om_ma: 'Ôm má',
  cung_tay: 'Cụng tay',
  xoe_tay: 'Xòe tay',
  khong_lam_gi: 'Nghỉ',
};

export const DIFFICULTY_NAMES: Record<Difficulty, string> = {
  easy: 'Dễ',
  medium: 'Vừa',
  hard: 'Khó',
};
