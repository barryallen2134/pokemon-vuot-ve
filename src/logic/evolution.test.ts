import { describe, expect, it } from 'vitest';
import { EVOLUTION_RULES, FORMS, isFormId, type SpriteId } from '../config/evolution';
import { POKEMON_IDS, type PokemonId } from '../config/pokemon';
import { belongsTo, canEvolve, evolve, getEvolutionOptions, levelOf, maxLevelOf, nextRequiredHearts } from './evolution';

const st = (species: PokemonId, form: SpriteId, hearts: number) => ({ species, form, hearts });
const EEVEELUTIONS = ['vaporeon', 'jolteon', 'flareon', 'espeon', 'umbreon', 'leafeon', 'glaceon', 'sylveon'];

describe('dữ liệu tiến hóa', () => {
  it('mọi dạng đích đều có trong FORMS, đúng loài gốc, mốc tim là 3 hoặc 5', () => {
    for (const [from, rule] of Object.entries(EVOLUTION_RULES)) {
      expect([3, 5]).toContain(rule!.requiredHearts);
      for (const t of rule!.targets) {
        expect(isFormId(t), `${from} -> ${t}`).toBe(true);
        const base = FORMS.find((f) => f.id === t)!.base;
        expect(belongsTo(base, t)).toBe(true);
      }
    }
  });

  it('mọi dạng trong FORMS đều đi tới được từ loài gốc của nó', () => {
    for (const f of FORMS) expect(belongsTo(f.base, f.id), f.id).toBe(true);
  });

  it('cấp tối đa: dòng 3 bậc là 3, dòng 2 bậc là 2, Eevee 2, con không có dòng là 1', () => {
    expect(maxLevelOf('charmander')).toBe(3);
    expect(maxLevelOf('pikachu')).toBe(2);
    expect(maxLevelOf('eevee')).toBe(2);
    expect(maxLevelOf('snorlax')).toBe(1);
    expect(levelOf('charmander', 'charmeleon')).toBe(2);
    expect(levelOf('charmander', 'charizard')).toBe(3);
  });
});

describe('canEvolve (ma trận kiểm thử)', () => {
  it('ca 1–2: rule 3 tim — 2 tim chặn, 3 tim cho phép', () => {
    expect(canEvolve(st('pikachu', 'pikachu', 2))).toMatchObject({ allowed: false, reason: 'NOT_ENOUGH_HEARTS' });
    expect(canEvolve(st('pikachu', 'pikachu', 3)).allowed).toBe(true);
  });

  it('4 tim: được nếu rule 3, chưa được nếu rule 5', () => {
    expect(canEvolve(st('charmander', 'charmander', 4)).allowed).toBe(true);
    expect(canEvolve(st('charmander', 'charmeleon', 4))).toMatchObject({ allowed: false, reason: 'NOT_ENOUGH_HEARTS' });
  });

  it('ca 3–4: rule 5 tim — 3 tim chặn, 5 tim cho phép', () => {
    expect(canEvolve(st('charmander', 'charmeleon', 3)).allowed).toBe(false);
    expect(canEvolve(st('charmander', 'charmeleon', 5)).allowed).toBe(true);
  });

  it('ca 5–6: Eevee 4 tim không có lựa chọn, 5 tim có đúng 8 dạng', () => {
    expect(getEvolutionOptions(st('eevee', 'eevee', 4))).toEqual([]);
    expect(getEvolutionOptions(st('eevee', 'eevee', 5)).map((f) => f.id)).toEqual(EEVEELUTIONS);
  });

  it('ca 7–8: cấp tối đa luôn bị chặn dù đủ tim', () => {
    expect(canEvolve(st('charmander', 'charizard', 5))).toMatchObject({ allowed: false, reason: 'MAX_LEVEL' });
    expect(canEvolve(st('pikachu', 'raichu', 5))).toMatchObject({ allowed: false, reason: 'MAX_LEVEL' });
    expect(canEvolve(st('eevee', 'sylveon', 5))).toMatchObject({ allowed: false, reason: 'MAX_LEVEL' });
    expect(getEvolutionOptions(st('eevee', 'umbreon', 5))).toEqual([]);
  });

  it('ca 10: con không có dòng tiến hóa bị chặn NO_RULE', () => {
    for (const id of ['snorlax', 'gengar', 'mimikyu', 'mew'] as const) {
      expect(canEvolve(st(id, id, 5))).toMatchObject({ allowed: false, reason: 'NO_RULE' });
    }
  });

  it('mốc tim tiếp theo', () => {
    expect(nextRequiredHearts(st('squirtle', 'squirtle', 0))).toBe(3);
    expect(nextRequiredHearts(st('squirtle', 'wartortle', 3))).toBe(5);
    expect(nextRequiredHearts(st('squirtle', 'blastoise', 5))).toBeNull();
    expect(nextRequiredHearts(st('mew', 'mew', 5))).toBeNull();
  });
});

describe('evolve', () => {
  it('ca 12: Eevee xác nhận một dạng thì trả đúng dạng đó', () => {
    expect(evolve(st('eevee', 'eevee', 5), 'eevee', 'umbreon')).toEqual({ ok: true, form: 'umbreon' });
  });

  it('ca 9: Eevee đã tiến hóa không chọn được nhánh khác', () => {
    expect(evolve(st('eevee', 'umbreon', 5), 'umbreon', 'sylveon')).toEqual({ ok: false, reason: 'MAX_LEVEL' });
  });

  it('bấm hai lần: lần sau thấy dạng đã đổi thì từ chối', () => {
    expect(evolve(st('eevee', 'umbreon', 5), 'eevee', 'sylveon')).toEqual({ ok: false, reason: 'ALREADY_EVOLVED' });
  });

  it('dạng không thuộc danh sách thì từ chối', () => {
    expect(evolve(st('eevee', 'eevee', 5), 'eevee', 'raichu')).toEqual({ ok: false, reason: 'INVALID_TARGET' });
    expect(evolve(st('eevee', 'eevee', 5), 'eevee', 'xyz')).toEqual({ ok: false, reason: 'INVALID_TARGET' });
    expect(evolve(st('charmander', 'charmander', 5), 'charmander', 'charizard')).toEqual({ ok: false, reason: 'INVALID_TARGET' });
  });

  it('thiếu tim thì từ chối, kể cả gọi thẳng', () => {
    expect(evolve(st('pikachu', 'pikachu', 2), 'pikachu', 'raichu')).toEqual({ ok: false, reason: 'NOT_ENOUGH_HEARTS' });
  });

  it('mọi loài trong game đều có kết quả hợp lệ ở 5 tim', () => {
    for (const id of POKEMON_IDS) {
      const c = canEvolve(st(id, id, 5));
      expect(c.allowed || c.reason === 'NO_RULE').toBe(true);
    }
  });
});
