# Workflow sửa tỉ lệ bắt Pokémon

File này viết theo repo `barryallen2134/pokemon-vuot-ve`, commit `add06c2`. Lưu thành `docs/TI-LE-BAT.md` rồi làm theo mục 4.

## 1. Vì sao cần sửa

| Vấn đề | Trong code hiện tại |
| --- | --- |
| Ném ở mốc 60 gần như tung đồng xu | Tỉ lệ = tin tưởng ÷ 100 × hệ số: Dễ 60%, Vừa 51%, Khó chỉ 42% |
| Trượt một lần là bị đẩy về vuốt ve | Trượt trừ 10 tin tưởng, từ 60 tụt xuống 50, dưới mốc nên phải vuốt lại rồi mới lấy bóng được |
| Vuốt ve thêm không đáng công với con khó | Tin tưởng 100 mà Gengar, Mew vẫn trượt 30% |
| Không biết mình có cơ hội bao nhiêu | Màn hình không hiện gì về tỉ lệ |
| Bóng lúc nào cũng lắc 3 lần | Kết quả chỉ được tính sau khi lắc, nên lắc không nói lên gì |

## 2. Luật mới

**Cơ hội bắt** tăng đều từ mốc 60 tới 100:

| Độ khó | Tin tưởng 60 | 70 | 80 | 90 | 100 | Cũ ở 60 → 100 |
| --- | --- | --- | --- | --- | --- | --- |
| Dễ | 65% | 74% | 83% | 91% | 100% | 60% → 100% |
| Vừa | 50% | 61% | 73% | 84% | 95% | 51% → 85% |
| Khó | 30% | 44% | 57% | 71% | 85% | 42% → 70% |

**Trượt không còn phạt nặng:**

- Trượt chỉ trừ 5 tin tưởng (cũ là 10), và **còn bóng thì ném tiếp ngay**, không bị đẩy về vuốt ve. Muốn tăng cơ hội thì bấm "Quay lại vuốt ve".
- Mỗi lần trượt trong cùng lần gặp, lần ném sau **dễ hơn 15%**.
- Hết 3 bóng hoặc tin tưởng về 0 thì Pokémon bỏ chạy, như cũ.

**Xác suất bắt được trong cả lần gặp** nếu ném liên tục đủ 3 bóng:

| Độ khó | Bắt đầu ném ở 60 | ở 80 | ở 100 |
| --- | --- | --- | --- |
| Dễ | 99% | 100% | 100% |
| Vừa | 94% | 100% | 100% |
| Khó | 82% | 96% | 100% |

Ném sớm vẫn có rủi ro với con khó, còn vuốt ve kỹ thì gần như chắc chắn. Đó là lý do để người chơi chịu khó làm quen.

**Người chơi nhìn thấy cơ hội:** dưới thanh tin tưởng có dòng "Cơ hội bắt: Thấp / Vừa / Cao / Gần như chắc". Với `?debug=1` thì hiện thêm con số phần trăm.

**Bóng lắc có ý nghĩa:** kết quả được tính trước khi bóng lắc. Bắt được thì lắc 3 lần rồi "tách". Trượt thì lắc 1–3 lần, trượt càng sát thì lắc càng nhiều, tạo cảm giác "suýt nữa".

Mọi con số nằm trong `BALANCE.catch`. Muốn chỉnh độ khó thì sửa ở đó rồi chạy `npm test`: test sẽ báo nếu tỉ lệ cả lần gặp ra ngoài mục tiêu.

## 3. Code dùng sẵn

Đã chạy `npx vitest run src/logic/catch.test.ts` trên code của repo: 7 test đều đạt.

### Thay `catchFactor` và `missPenalty` trong `src/config/balance.ts`

```ts
  /** Tỉ lệ bắt (docs/TI-LE-BAT.md). Công thức trong src/logic/catch.ts. */
  catch: {
    /** Cơ hội khi tin tưởng vừa đủ mốc lấy bóng. */
    atThreshold: { easy: 0.65, medium: 0.5, hard: 0.3 } as Record<Difficulty, number>,
    /** Cơ hội khi tin tưởng 100. */
    atMax: { easy: 1.0, medium: 0.95, hard: 0.85 } as Record<Difficulty, number>,
    /** Mỗi lần trượt trong cùng lần gặp, lần ném sau dễ hơn thêm. */
    bonusPerMiss: 0.15,
    /** Ném trượt trừ tin tưởng. */
    missPenalty: -5,
  },
```

### File mới `src/logic/catch.ts`

```ts
// Tỉ lệ bắt Pokémon. Hàm thuần, không đụng Phaser hay DOM. Con số nằm trong BALANCE.catch.
import { BALANCE } from '../config/balance';
import type { Difficulty } from '../config/pokemon';

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * Cơ hội bắt (0 đến 1).
 * - Ở mốc lấy bóng (60) là atThreshold, tin tưởng 100 là atMax, ở giữa tăng đều.
 * - Dưới mốc (sau khi ném trượt) giảm dần theo tin tưởng.
 * - Mỗi lần trượt trong lần gặp này cộng thêm bonusPerMiss: càng ném càng dễ trúng.
 */
export function catchChance(trust: number, difficulty: Difficulty, misses = 0): number {
  const c = BALANCE.catch;
  const th = BALANCE.ballThreshold;
  const lo = c.atThreshold[difficulty];
  const hi = c.atMax[difficulty];
  const base = trust >= th
    ? lo + ((clamp(trust, th, BALANCE.trustMax) - th) / (BALANCE.trustMax - th)) * (hi - lo)
    : lo * clamp(trust, 0, th) / th;
  return clamp(base + misses * c.bonusPerMiss, 0, 1);
}

export interface CatchRoll {
  caught: boolean;
  /** Số lần bóng lắc trước khi có kết quả: bắt được luôn là 3; trượt là 1 đến 3, càng sát càng nhiều. */
  shakes: 1 | 2 | 3;
}

/** `rand` trả về số trong [0, 1), truyền vào để test được. */
export function rollCatch(trust: number, difficulty: Difficulty, misses = 0, rand: () => number = Math.random): CatchRoll {
  const chance = catchChance(trust, difficulty, misses);
  const r = rand();
  if (r < chance) return { caught: true, shakes: 3 };
  // Trượt sát (r chỉ hơn chance một chút) thì bóng lắc nhiều lần hơn, cho cảm giác "suýt nữa"
  const closeness = chance >= 1 ? 1 : 1 - (r - chance) / (1 - chance);
  return { caught: false, shakes: closeness > 0.66 ? 3 : closeness > 0.33 ? 2 : 1 };
}

export type AfterMiss = { trust: number; next: 'aiming' | 'escaped' };

/**
 * Ném trượt: trừ missPenalty tin tưởng. Còn bóng thì ném tiếp được ngay, kể cả khi tin tưởng tụt dưới 60
 * (người chơi có thể bấm "Quay lại vuốt ve" để tăng cơ hội). Hết bóng hoặc tin tưởng về 0 thì bỏ chạy.
 */
export function afterMiss(trust: number, ballsLeft: number): AfterMiss {
  const t = clamp(trust + BALANCE.catch.missPenalty, 0, BALANCE.trustMax);
  if (ballsLeft <= 0 || t <= 0) return { trust: t, next: 'escaped' };
  return { trust: t, next: 'aiming' };
}

/** Chữ cho người chơi thay vì con số. */
export function chanceWord(chance: number): string {
  if (chance >= 0.9) return 'Gần như chắc';
  if (chance >= 0.7) return 'Cao';
  if (chance >= 0.45) return 'Vừa';
  if (chance > 0) return 'Thấp';
  return 'Chưa thể';
}

/** Xác suất bắt được trong cả lần gặp nếu ném liên tục từ mức tin tưởng `trust` (dùng để cân bằng và test). */
export function encounterOdds(trust: number, difficulty: Difficulty, balls = BALANCE.ballsPerEncounter): number {
  let fail = 1;
  let t = trust;
  for (let i = 0; i < balls && t > 0; i++) {
    fail *= 1 - catchChance(t, difficulty, i);
    t = clamp(t + BALANCE.catch.missPenalty, 0, BALANCE.trustMax);
  }
  return 1 - fail;
}
```

### File mới `src/logic/catch.test.ts`

```ts
import { describe, expect, it } from 'vitest';
import { afterMiss, catchChance, chanceWord, encounterOdds, rollCatch } from './catch';

describe('tỉ lệ bắt', () => {
  it('ở mốc 60 và ở 100 đúng như bảng', () => {
    expect(catchChance(60, 'easy')).toBeCloseTo(0.65);
    expect(catchChance(60, 'medium')).toBeCloseTo(0.5);
    expect(catchChance(60, 'hard')).toBeCloseTo(0.3);
    expect(catchChance(100, 'easy')).toBeCloseTo(1);
    expect(catchChance(100, 'hard')).toBeCloseTo(0.85);
    expect(catchChance(80, 'medium')).toBeCloseTo(0.725);
  });

  it('vuốt ve thêm luôn làm cơ hội tăng, không bao giờ vượt 1', () => {
    for (const d of ['easy', 'medium', 'hard'] as const) {
      let prev = -1;
      for (let t = 0; t <= 100; t += 5) {
        const c = catchChance(t, d);
        expect(c).toBeGreaterThanOrEqual(prev);
        expect(c).toBeLessThanOrEqual(1);
        prev = c;
      }
    }
  });

  it('mỗi lần trượt, lần sau dễ hơn', () => {
    expect(catchChance(55, 'hard', 1)).toBeGreaterThan(catchChance(60, 'hard', 0));
  });

  it('bóng lắc 3 lần khi bắt được, trượt sát thì lắc nhiều hơn trượt xa', () => {
    expect(rollCatch(60, 'medium', 0, () => 0.1)).toEqual({ caught: true, shakes: 3 });
    expect(rollCatch(60, 'medium', 0, () => 0.55)).toEqual({ caught: false, shakes: 3 });
    expect(rollCatch(60, 'medium', 0, () => 0.75)).toEqual({ caught: false, shakes: 2 });
    expect(rollCatch(60, 'medium', 0, () => 0.95)).toEqual({ caught: false, shakes: 1 });
  });

  it('trượt: trừ 5, còn bóng thì ném tiếp ngay, hết bóng thì bỏ chạy', () => {
    expect(afterMiss(60, 2)).toEqual({ trust: 55, next: 'aiming' });
    expect(afterMiss(80, 0)).toEqual({ trust: 75, next: 'escaped' });
    expect(afterMiss(4, 2)).toEqual({ trust: 0, next: 'escaped' });
  });

  it('ném ngay ở mốc 60 với 3 bóng: dễ trên 95%, vừa trên 88%, khó từ 75% đến 88%', () => {
    expect(encounterOdds(60, 'easy')).toBeGreaterThan(0.95);
    expect(encounterOdds(60, 'medium')).toBeGreaterThan(0.88);
    const hard = encounterOdds(60, 'hard');
    expect(hard).toBeGreaterThan(0.75);
    expect(hard).toBeLessThan(0.88);
  });

  it('chữ hiển thị', () => {
    expect(chanceWord(0.3)).toBe('Thấp');
    expect(chanceWord(0.5)).toBe('Vừa');
    expect(chanceWord(0.8)).toBe('Cao');
    expect(chanceWord(0.95)).toBe('Gần như chắc');
  });
});
```

## 4. Các bước

### Bước 0: Giữ mốc

```text
git add -A
git commit -m "Moc truoc khi sua ti le bat"
git switch -c sua-ti-le-bat
```

### Bước 1: Thay luật tỉ lệ bắt

```text
Đọc docs/TI-LE-BAT.md mục 2 và 3.
- Trong src/config/balance.ts: xóa catchFactor và missPenalty, thêm khối catch đúng như mục 3.
- Chép nguyên văn src/logic/catch.ts và src/logic/catch.test.ts.
- Xóa catchChance, rollCatch, AfterMiss, afterMiss khỏi src/logic/rules.ts và các test tương ứng trong src/logic/rules.test.ts. Giữ canTakeBall.
- Chưa sửa Encounter.ts. Chạy npm test và báo kết quả (build sẽ còn lỗi ở Encounter.ts, Bước 2 sửa).
```

**Kiểm tra:** `npm test` đạt hết, kể cả 7 test của `catch.test.ts`.

### Bước 2: Gắn vào màn Làm quen

```text
Đọc docs/TI-LE-BAT.md mục 2. Sửa src/scenes/Encounter.ts, chỉ dùng hàm trong src/logic/catch.ts.
- Thêm biến misses (số lần trượt trong lần gặp này), đặt về 0 trong create().
- Tung kết quả TRƯỚC khi bóng lắc: trong absorb(), trước khi gọi shake(), gọi rollCatch(this.trust, def.difficulty, this.misses) và lưu lại. shake() lắc đúng roll.shakes lần rồi gọi result(). result() dùng kết quả đã lưu, không tung lại.
- Bắt được: sau lần lắc thứ 3 thì kêu tiếng "tách" (sfx.caught) như cũ.
- Trượt: misses tăng 1, dùng afterMiss mới. Còn bóng thì về thẳng trạng thái aiming (giữ engine.setMode('throw')), lời dẫn "Trượt rồi! Lần sau dễ trúng hơn." trong 1,5 giây rồi về lời của aiming. Nút "Quay lại vuốt ve (Esc)" vẫn có.
- Nếu đang aiming mà tin tưởng dưới 60 (do trượt) thì vẫn ném được. Nhưng đã quay lại vuốt ve thì phải lên lại 60 mới lấy bóng được, như cũ.
- Bảng trạng thái: dưới thanh tin tưởng thêm dòng "Cơ hội bắt: {chanceWord(catchChance(trust, difficulty, misses))}". Dưới mốc 60 khi đang vuốt ve thì ghi "Cơ hội bắt: cần tin tưởng 60". Cập nhật mỗi khi tin tưởng hoặc misses đổi. Có ?debug=1 thì thêm số phần trăm.
- Nếu dòng mới làm bảng trạng thái tràn, tăng h của ENCOUNTER_UI.status trong src/config/encounterLayout.ts và để test bố cục kiểm tra lại.
- Lời dẫn khi vừa đủ 60: "{tên} tin bạn rồi! Lấy bóng ngay, hoặc vuốt ve thêm để chắc ăn hơn."
```

**Kiểm tra:** với `?debug=1`:

1. Gặp Eevee, vuốt tới 60, dòng ghi "Vừa 65%". Vuốt tới 100 thì ghi "Gần như chắc 100%" và ném lần nào cũng trúng.
2. Gặp Gengar ở 60, ném trượt: được ném tiếp ngay, tin tưởng 55, cơ hội tăng lên khoảng 43%.
3. Ném nhiều lần: có lúc bóng lắc 1 lần, có lúc 2–3 lần rồi mới bật ra.
4. Ném trượt cả 3 bóng thì Pokémon bỏ chạy, 20 giây sau quay lại đồng cỏ.

### Bước 3: Cập nhật tài liệu

```text
Đọc docs/TI-LE-BAT.md. Trong docs/SPEC.md, bảng "Con số cân bằng": thay dòng "Tỉ lệ bắt được" và "Ném trượt" bằng luật mới ở mục 2 (gồm bảng cơ hội và việc ném tiếp ngay). Sửa chỗ nào khác trong docs/ còn nói "tin tưởng ÷ 100 × hệ số" hoặc "trừ 10 tin tưởng". Chạy npm test và npm run build.
```

**Kiểm tra:** `npm run build` không lỗi. Nhờ một người chưa chơi bắt thử Mew: họ hiểu vì sao nên vuốt ve thêm trước khi ném.

## 5. Chỉnh thêm nếu cần

| Muốn | Sửa trong `BALANCE.catch` |
| --- | --- |
| Con khó khó hơn | Giảm `atThreshold.hard` (ví dụ 0,25) |
| Ít hên xui hơn | Tăng `bonusPerMiss` lên 0,2 |
| Vuốt kỹ thì chắc chắn bắt được | Đặt `atMax` của cả 3 độ khó bằng 1 |
| Trượt phạt nặng hơn | `missPenalty` về −10 |

Sửa xong chạy `npm test`. Test cuối trong `catch.test.ts` giữ mục tiêu: Dễ trên 95%, Vừa trên 88%, Khó từ 75% đến 88% (ném ngay ở mốc 60). Cố tình đổi mục tiêu thì sửa cả test đó.
