# Workflow: tỉ lệ bắt Mew còn 5%

Workflow này viết cho repo `barryallen2134/pokemon-vuot-ve`, commit `6c7da72`. Repo đã có luật riêng cho Mew từ `docs/TI-LE-BAT-MEW.md`, nên lần này chỉ đổi con số và sửa test cho khớp. Lưu file này thành `docs/TI-LE-BAT-MEW-5.md`.

## 1. Luật mới cho Mew

Khi tin tưởng đạt 60 trở lên, mỗi lần ném có **đúng 5%** cơ hội bắt, dù tin tưởng là 60 hay 100. Ném trượt cũng không cộng thêm cơ hội.

| Tin tưởng | 50 (sau khi trượt) | 60 | 70 | 80 | 90 | 100 |
| --- | --- | --- | --- | --- | --- | --- |
| Hiện tại | 2,5% | 3% | 4,5% | 6% | 7,5% | 9% |
| Sau khi sửa | 4,2% | 5% | 5% | 5% | 5% | 5% |

- Mỗi lần ném trượt bị trừ 5 tin tưởng. Nếu tin tưởng tụt xuống dưới 60 thì cơ hội thấp hơn 5% một chút. Người chơi bấm "Quay lại vuốt ve" để lấy lại 5%.
- Ném đủ 3 bóng trong một lần gặp: bắt đầu từ tin tưởng 100 thì bắt được khoảng 14%, bắt đầu từ 60 thì khoảng 13%. Tính ra, trung bình người chơi phải gặp Mew khoảng 7 lần mới bắt được.
- Vì cơ hội không còn tăng theo tin tưởng, vuốt Mew lên 100 trước khi ném không giúp bắt dễ hơn, chỉ giúp còn dư tin tưởng khi ném trượt.
- Các Pokémon khác giữ nguyên luật cũ.

## 2. Code cần sửa

Tôi đã sửa thử trên code của repo: `npm test` đạt cả 98 test, `tsc` không báo lỗi. File `mew-5-phan-tram.patch` đi kèm chứa đúng phần sửa dưới đây.

### `src/config/balance.ts`, khối `catch.override`

```ts
      mew: { atThreshold: 0.05, atMax: 0.05, bonusPerMiss: 0, maxChance: 0.05 },
```

### `src/logic/catch.test.ts`: thay test Mew cũ bằng test này

```ts
  it('Mew: mỗi lần ném tối đa 5%, dù tin tưởng 100 hay đã trượt', () => {
    for (let t = 0; t <= 100; t += 5) {
      for (let m = 0; m <= 2; m++) expect(catchChance(t, 'hard', m, 'mew')).toBeLessThanOrEqual(0.05 + 1e-9);
    }
    expect(catchChance(60, 'hard', 0, 'mew')).toBeCloseTo(0.05);
    expect(catchChance(100, 'hard', 0, 'mew')).toBeCloseTo(0.05);
    expect(catchChance(100, 'hard', 2, 'mew')).toBeCloseTo(0.05);
    // Tin tưởng tụt dưới 60 sau khi trượt thì thấp hơn 5% một chút
    expect(catchChance(50, 'hard', 1, 'mew')).toBeLessThan(0.05);
    // Cả lần gặp, ném 3 bóng từ tin tưởng 100: khoảng 14%
    expect(encounterOdds(100, 'hard', 3, 'mew')).toBeCloseTo(1 - 0.95 ** 3, 3);
  });
```

Không cần sửa `catch.ts` hay `Encounter.ts`. Hai file này đã đọc số của Mew từ `balance.ts`.

## 3. Các bước

### Bước 0: Tạo mốc để quay lại nếu cần

```text
git add -A
git commit -m "Moc truoc khi doi ti le Mew 5%"
```

### Bước 1: Đổi con số và sửa test

Có hai cách, chọn một:

- Áp patch có sẵn: chạy `git apply mew-5-phan-tram.patch`, rồi chạy `npm test`.
- Hoặc dán lệnh sau cho AI:

```text
Đọc docs/TI-LE-BAT-MEW-5.md mục 2.
- src/config/balance.ts: đổi dòng mew trong BALANCE.catch.override thành atThreshold 0.05, atMax 0.05, bonusPerMiss 0, maxChance 0.05.
- src/logic/catch.test.ts: thay test "Mew: mỗi lần ném luôn dưới 10%..." bằng test ở mục 2.
- Không sửa catch.ts, Encounter.ts.
- Chạy npm test.
```

**Kiểm tra:** chạy `npm test`, tất cả test phải đạt.

### Bước 2: Thử trong game

Mở game với `?debug=1` rồi kiểm tra:

1. Gặp Mew, vuốt tới 60: dòng "Cơ hội bắt" ghi "Thấp 5%".
2. Vuốt tiếp tới 100: vẫn ghi 5%.
3. Ném trượt một lần: vẫn 5%. Nếu tin tưởng đã tụt dưới 60 thì số hiện thấp hơn 5% một chút.
4. Gặp Gengar: ở mốc 60 vẫn là 30% như cũ.

### Bước 3: Cập nhật tài liệu

```text
Trong docs/SPEC.md, sửa dòng Mew ở bảng con số cân bằng (dòng 112) thành:
"| Mew (huyền thoại) | mỗi lần ném 5% từ tin tưởng 60 trở lên, không cộng khi trượt, tối đa 5% (docs/TI-LE-BAT-MEW-5.md) |"
Trong docs/TI-LE-BAT-MEW.md, thêm một dòng ở đầu file: "Đã thay bằng docs/TI-LE-BAT-MEW-5.md."
Chạy npm test và npm run build.
```

Muốn Mew khó hơn hay dễ hơn thì chỉ cần sửa 3 số `atThreshold`, `atMax`, `maxChance` của Mew trong `balance.ts`, để cả 3 bằng nhau.
