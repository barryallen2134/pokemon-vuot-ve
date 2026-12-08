import { describe, expect, it } from 'vitest';
import { PET_LABELS, POKEMON, type PokemonId } from './pokemon';

// Đọc manifest và danh sách ảnh thật trong public/assets/pmd (Vite quét lúc chạy test)
const manifestMod = import.meta.glob<{ pokemon: Record<PokemonId, { anims: Record<string, { file: string }>; portraits: Record<string, string> }> }>(
  '../../public/assets/pmd/manifest.json',
  { eager: true, import: 'default' },
);
const manifest = Object.values(manifestMod)[0];
const PNG = new Set(
  Object.keys(import.meta.glob('../../public/assets/pmd/**/*.png')).map((p) => p.replace('../../public/assets/pmd/', '')),
);

describe('danh sách Pokémon', () => {
  it('có đúng 14 con, không trùng id và không trùng số', () => {
    expect(POKEMON).toHaveLength(14);
    expect(new Set(POKEMON.map((p) => p.id)).size).toBe(14);
    expect(new Set(POKEMON.map((p) => p.dex)).size).toBe(14);
    for (const p of POKEMON) expect(p.dex).toMatch(/^\d{4}$/);
  });

  it('mỗi con có đủ 5 biểu cảm với 5 chân dung khác nhau', () => {
    for (const p of POKEMON) {
      const portraits = PET_LABELS.map((l) => p.expressions[l][0]);
      expect(portraits, p.name).toHaveLength(5);
      expect(new Set(portraits).size, p.name).toBe(5);
    }
  });

  it('động tác thích khác động tác ghét', () => {
    for (const p of POKEMON) expect(p.likes, p.name).not.toBe(p.hates);
  });

  it('mỗi động tác có ít nhất 2 con thích và 2 con ghét', () => {
    for (const label of PET_LABELS) {
      expect(POKEMON.filter((p) => p.likes === label).length, `thích ${label}`).toBeGreaterThanOrEqual(2);
      expect(POKEMON.filter((p) => p.hates === label).length, `ghét ${label}`).toBeGreaterThanOrEqual(2);
    }
  });
});

describe('file sprite thật trong public/assets/pmd', () => {
  it('đã có manifest cho đủ 14 con', () => {
    expect(manifest).toBeDefined();
    for (const p of POKEMON) expect(manifest.pokemon[p.id], p.name).toBeDefined();
  });

  it('mọi chân dung và animation được nhắc tới đều có file', () => {
    for (const p of POKEMON) {
      const m = manifest.pokemon[p.id];
      const pairs = [p.idle, ...PET_LABELS.map((l) => p.expressions[l])];
      const anims = [...pairs.map((x) => x[1]), ...(p.meadowAnims ?? []), 'Idle', 'Walk'];
      for (const [portrait] of pairs) {
        const file = m.portraits[portrait];
        expect(file, `${p.name} chân dung ${portrait}`).toBeDefined();
        expect(PNG.has(file), `${p.name} thiếu file ${file}`).toBe(true);
      }
      for (const anim of anims) {
        const info = m.anims[anim];
        expect(info, `${p.name} animation ${anim}`).toBeDefined();
        expect(PNG.has(info.file), `${p.name} thiếu file ${info.file}`).toBe(true);
      }
    }
  });
});
