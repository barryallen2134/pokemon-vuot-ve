Đã thay bằng docs/TI-LE-BAT-MEW-5.md.

# Workflow: tỉ lệ bắt Mew dưới 10%

Làm sau `docs/TI-LE-BAT.md` (cần có `src/logic/catch.ts` và `BALANCE.catch`). Lưu file này thành `docs/TI-LE-BAT-MEW.md`.

## 1. Luật cho Mew

Mew là Pokémon huyền thoại nên mỗi lần ném **luôn dưới 10%**, dù vuốt ve tới đâu hay đã trượt bao nhiêu lần. Các con khác giữ nguyên luật ở TI-LE-BAT.md.

| Tin tưởng | 60 | 70 | 80 | 90 | 100 |
| --- | --- | --- | --- | --- | --- |
| Mỗi lần ném | 3% | 4,5% | 6% | 7,5% | 9% |

- Trượt **không** cộng thêm cơ hội cho Mew (con khác được +15%), và cơ hội không bao giờ vượt 9%.
- Cả lần gặp, ném đủ 3 bóng: bắt đầu ở 60 là khoảng 8%, ở 80 khoảng 15%, ở 100 khoảng 23%. Trung bình người chơi phải gặp Mew khoảng 4 lần nếu vuốt ve tới 100.
- Hết bóng thì Mew bỏ chạy và quay lại đồng cỏ sau 20 giây như các con khác.

Muốn khó hơn hay dễ hơn thì sửa `BALANCE.catch.override.mew`, giữ `maxChance` dưới 0,1.

## 2. Code dùng sẵn

Đã chạy trên code của repo cộng với TI-LE-BAT.md: 9 test đều đạt.

### Thêm vào khối `catch` trong `src/config/balance.ts`

```ts
    /** Con huyền thoại: ghi đè cơ hội, không cộng thêm khi trượt, và không bao giờ vượt maxChance. */
    override: {
      mew: { atThreshold: 0.03, atMax: 0.09, bonusPerMiss: 0, maxChance: 0.09 },
    } as Partial<Record<PokemonId, { atThreshold: number; atMax: number; bonusPerMiss: number; maxChance: number }>>,
```

### Thay hàm `catchChance` trong `src/logic/catch.ts`

Thêm `PokemonId` vào dòng import từ `../config/pokemon`.

```ts
export function catchChance(trust: number, difficulty: Difficulty, misses = 0, id?: PokemonId): number {
  const c = BALANCE.catch;
  const o = id ? c.override[id] : undefined;
  const th = BALANCE.ballThreshold;
  const lo = o?.atThreshold ?? c.atThreshold[difficulty];
  const hi = o?.atMax ?? c.atMax[difficulty];
  const bonus = o?.bonusPerMiss ?? c.bonusPerMiss;
  const base = trust >= th
    ? lo + ((clamp(trust, th, BALANCE.trustMax) - th) / (BALANCE.trustMax - th)) * (hi - lo)
    : lo * clamp(trust, 0, th) / th;
  return clamp(base + misses * bonus, 0, o?.maxChance ?? 1);
}
```

`rollCatch` và `encounterOdds` nhận thêm tham số cuối `id?: PokemonId` và truyền xuống `catchChance`.

### Thêm vào cuối `src/logic/catch.test.ts` (trong khối `describe`)

```ts
  it('Mew: mỗi lần ném luôn dưới 10%, dù tin tưởng 100 hay đã trượt', () => {
    for (let t = 0; t <= 100; t += 5) {
      for (let m = 0; m <= 2; m++) expect(catchChance(t, 'hard', m, 'mew')).toBeLessThan(0.1);
    }
    expect(catchChance(60, 'hard', 0, 'mew')).toBeCloseTo(0.03);
    expect(catchChance(100, 'hard', 2, 'mew')).toBeCloseTo(0.09);
    // Cả lần gặp, ném 3 bóng từ tin tưởng 100: khoảng 1/4
    expect(encounterOdds(100, 'hard', 3, 'mew')).toBeLessThan(0.26);
    expect(encounterOdds(100, 'hard', 3, 'mew')).toBeGreaterThan(0.2);
  });

  it('con khó khác không bị ảnh hưởng', () => {
    expect(catchChance(60, 'hard', 0, 'gengar')).toBeCloseTo(0.3);
  });
```

## 3. Các bước

### Bước 1: Thêm luật Mew

```text
Đọc docs/TI-LE-BAT-MEW.md mục 2.
- Thêm khối override vào BALANCE.catch trong src/config/balance.ts.
- Thay catchChance trong src/logic/catch.ts đúng như mục 2. Thêm tham số cuối id?: PokemonId cho rollCatch và encounterOdds, truyền xuống catchChance.
- Thêm 2 test ở mục 2 vào src/logic/catch.test.ts.
- Chạy npm test.
```

**Kiểm tra:** `npm test` đạt hết, có 2 test mới về Mew.

### Bước 2: Dùng trong màn Làm quen

```text
Đọc docs/TI-LE-BAT-MEW.md. Trong src/scenes/Encounter.ts, mọi chỗ gọi catchChance và rollCatch phải truyền thêm this.id (id của Pokémon đang gặp) ở tham số cuối, để dòng "Cơ hội bắt" và kết quả ném đều theo luật riêng của Mew.
- Khi gặp Mew và đủ 60 tin tưởng: lời dẫn "Mew rất khó bắt! Mỗi lần ném chỉ có chút xíu cơ hội." thay cho lời thường.
- Mew trượt thì lời dẫn là "Trượt rồi! Mew là huyền thoại, cứ thử tiếp nhé." (không nói "lần sau dễ trúng hơn", vì Mew không được cộng).
- Chạy npm run build.
```

**Kiểm tra:** với `?debug=1`, gặp Mew, vuốt tới 100: dòng "Cơ hội bắt" ghi "Thấp 9%". Ném trượt rồi ném tiếp: vẫn 9%, không tăng. Gặp Gengar: vẫn 30% ở mốc 60 như cũ.

### Bước 3: Cập nhật tài liệu

```text
Thêm vào bảng "Con số cân bằng" trong docs/SPEC.md một dòng: "Mew (huyền thoại): mỗi lần ném 3% ở tin tưởng 60, 9% ở 100, không cộng khi trượt, tối đa 9%". Chạy npm test và npm run build.
```
