// Luật tiến hóa (docs/TIEN-HOA.md). Hàm thuần, không đụng Phaser, DOM hay bản lưu.
// Level = giai đoạn tiến hóa: dạng gốc là cấp 1, mỗi lần tiến hóa lên 1 cấp; dạng cuối dòng là cấp tối đa.
import { EVOLUTION_RULES, FORMS, getForm, isFormId, type EvolutionRule, type FormDef, type SpriteId } from '../config/evolution';
import { getPokemon, type PokemonId } from '../config/pokemon';

/** Một Pokémon người chơi đang có: loài gốc (cũng là ID cá thể), dạng hiện tại và số tim. */
export interface EvoState {
  species: PokemonId;
  form: SpriteId;
  hearts: number;
}

export type EvoBlock = 'NO_RULE' | 'NOT_ENOUGH_HEARTS' | 'MAX_LEVEL' | 'ALREADY_EVOLVED';

export interface EvoCheck {
  allowed: boolean;
  reason?: EvoBlock;
  rule?: EvolutionRule;
}

/** Các bước từ loài gốc tới `form`; null nếu `form` không thuộc dòng của loài này. */
function pathTo(species: PokemonId, form: SpriteId): SpriteId[] | null {
  const walk = (cur: SpriteId, path: SpriteId[]): SpriteId[] | null => {
    if (cur === form) return path;
    for (const t of EVOLUTION_RULES[cur]?.targets ?? []) {
      const r = walk(t, [...path, t]);
      if (r) return r;
    }
    return null;
  };
  return walk(species, [species]);
}

/** Dạng `form` có thuộc dòng tiến hóa của `species` không (kể cả chính nó). */
export function belongsTo(species: PokemonId, form: SpriteId): boolean {
  return pathTo(species, form) !== null;
}

/** Cấp hiện tại: 1 ở dạng gốc. Dạng không thuộc dòng thì coi như dạng gốc. */
export function levelOf(species: PokemonId, form: SpriteId): number {
  return pathTo(species, form)?.length ?? 1;
}

/** Cấp tối đa của dòng (dòng dài nhất). Con không có dòng tiến hóa là 1. */
export function maxLevelOf(species: PokemonId): number {
  const depth = (cur: SpriteId): number => 1 + Math.max(0, ...(EVOLUTION_RULES[cur]?.targets ?? []).map(depth));
  return depth(species);
}

export function canEvolve(s: EvoState): EvoCheck {
  if (!EVOLUTION_RULES[s.species]) return { allowed: false, reason: 'NO_RULE' };
  if (levelOf(s.species, s.form) >= maxLevelOf(s.species)) return { allowed: false, reason: 'MAX_LEVEL' };
  const rule = EVOLUTION_RULES[s.form];
  if (!rule) return { allowed: false, reason: 'NO_RULE' };
  if (s.hearts < rule.requiredHearts) return { allowed: false, reason: 'NOT_ENOUGH_HEARTS', rule };
  return { allowed: true, rule };
}

/** Các dạng có thể tiến hóa thành ngay bây giờ (rỗng nếu chưa được tiến hóa). */
export function getEvolutionOptions(s: EvoState): FormDef[] {
  const c = canEvolve(s);
  return c.allowed && c.rule ? c.rule.targets.map(getForm) : [];
}

/** Mốc tim cho lần tiến hóa tiếp theo, hoặc null nếu không còn tiến hóa. */
export function nextRequiredHearts(s: EvoState): number | null {
  const c = canEvolve(s);
  return c.allowed || c.reason === 'NOT_ENOUGH_HEARTS' ? (c.rule?.requiredHearts ?? null) : null;
}

export type EvolveResult =
  | { ok: true; form: SpriteId }
  | { ok: false; reason: EvoBlock | 'INVALID_TARGET' };

/**
 * Kiểm tra lại toàn bộ điều kiện rồi trả về dạng mới. `expectedForm` là dạng người chơi nhìn thấy khi bấm:
 * khác dạng hiện tại (bấm hai lần, dữ liệu đã đổi) thì từ chối ALREADY_EVOLVED.
 */
export function evolve(s: EvoState, expectedForm: SpriteId, target: unknown): EvolveResult {
  if (s.form !== expectedForm) return { ok: false, reason: 'ALREADY_EVOLVED' };
  const c = canEvolve(s);
  if (!c.allowed || !c.rule) return { ok: false, reason: c.reason ?? 'NO_RULE' };
  if (!isFormId(target) || !c.rule.targets.includes(target)) return { ok: false, reason: 'INVALID_TARGET' };
  return { ok: true, form: target };
}

/** Tên hiển thị của một dạng (loài gốc hoặc dạng tiến hóa). */
export function spriteName(id: SpriteId): string {
  return isFormId(id) ? getForm(id).name : getPokemon(id).name;
}

/** Lời giải thích khi không tiến hóa được, để hiện cho người chơi. */
export function blockText(reason: EvoBlock | 'INVALID_TARGET', s: EvoState): string {
  switch (reason) {
    case 'MAX_LEVEL':
      return 'Đã đạt cấp tối đa — không thể tiến hóa';
    case 'NOT_ENOUGH_HEARTS': {
      const need = (EVOLUTION_RULES[s.form]?.requiredHearts ?? 0) - s.hearts;
      return `Còn ${need} tim nữa để tiến hóa`;
    }
    case 'ALREADY_EVOLVED':
      return 'Bạn ấy vừa tiến hóa rồi';
    case 'INVALID_TARGET':
      return 'Dạng tiến hóa không hợp lệ';
    default:
      return '';
  }
}

/** Dạng tiến hóa của một loài gốc (để kiểm tra dữ liệu). */
export const formsOf = (species: PokemonId) => FORMS.filter((f) => f.base === species);
