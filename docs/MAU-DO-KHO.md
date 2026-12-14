# Workflow: tô màu chữ Dễ, Vừa, Khó

File này viết theo repo `barryallen2134/pokemon-vuot-ve`, commit `add06c2`. Lưu thành `docs/MAU-DO-KHO.md` rồi làm theo mục 3.

## 1. Chữ độ khó đang hiện ở đâu

| Chỗ | File | Hiện tại |
| --- | --- | --- |
| Bảng trạng thái màn Làm quen | `src/scenes/Encounter.ts`, dòng 537 | "Pikachu · Vừa", cùng một màu tím |
| Nhãn tên khi rê chuột ở đồng cỏ | `src/scenes/Meadow.ts`, dòng 328 | "Mew · Khó", cùng màu chữ thường |

## 2. Màu mới

| Độ khó | Màu | Mã | Độ tương phản trên nền bảng `#FFFBEF` |
| --- | --- | --- | --- |
| Dễ | Xanh lá đậm | `#257A36` | 5,2 : 1 |
| Vừa | Cam đất | `#9A5500` | 5,5 : 1 |
| Khó | Đỏ hồng đậm | `#B8283F` | 6,0 : 1 |

Cả 3 màu đều đạt mức dễ đọc tối thiểu 4,5 : 1 trên nền bảng, nền tường và nền ô Album. Không đặt chữ màu lên nút vàng `#FFC94D`, vì độ tương phản ở đó chỉ còn 3,5–4 : 1.

Màu chỉ là phần thêm: chữ "Dễ", "Vừa", "Khó" vẫn giữ nguyên, nên người khó phân biệt màu vẫn đọc được.

## 3. Các bước

### Bước 0: Giữ mốc

```text
git add -A
git commit -m "Moc truoc khi to mau do kho"
git switch -c mau-do-kho
```

### Bước 1: Thêm màu và hàm dùng chung

```text
Đọc docs/MAU-DO-KHO.md mục 2.
- src/config/palette.ts: thêm 3 màu vào PALETTE, ngay dưới nhóm Giao diện:
    diffEasy: '#257A36',
    diffMedium: '#9A5500',
    diffHard: '#B8283F',
  CSS tự có biến --p-diff-easy, --p-diff-medium, --p-diff-hard qua src/ui/theme.ts.
- src/style.css: thêm
    .diff-easy { color: var(--p-diff-easy); }
    .diff-medium { color: var(--p-diff-medium); }
    .diff-hard { color: var(--p-diff-hard); }
- src/ui/hud.ts: thêm hàm difficultyTag(d: Difficulty) trả về <span class="diff diff-easy|diff-medium|diff-hard"> chứa DIFFICULTY_NAMES[d], có title "Độ khó: Dễ" (hoặc Vừa, Khó).
- Không đổi DIFFICULTY_NAMES và không đổi màu nào khác.
```

### Bước 2: Dùng ở các màn

```text
Đọc docs/MAU-DO-KHO.md mục 1.
- src/scenes/Encounter.ts: dòng tên trong bảng trạng thái giữ tên màu cũ, chỉ phần độ khó dùng difficultyTag(def.difficulty). Dấu " · " giữ màu cũ.
- src/scenes/Meadow.ts: nhãn tên khi rê chuột đổi từ textContent sang replaceChildren(tên, " · ", difficultyTag(d.difficulty)).
- Nếu Album hoặc thẻ con đang chọn ở nhà có hiện độ khó thì dùng difficultyTag ở đó luôn; nếu chưa có thì không thêm.
- Chạy npm test và npm run build.
```

**Kiểm tra:**

1. Ở đồng cỏ, rê chuột lên Eevee, Pikachu, Mew: chữ "Dễ" xanh lá, "Vừa" cam, "Khó" đỏ hồng.
2. Vào màn Làm quen với 3 con đó: bảng trạng thái có màu đúng như trên, tên Pokémon vẫn màu cũ.
3. Đứng cách màn hình 2 m vẫn đọc rõ chữ độ khó.

### Bước 3: Ghi vào tài liệu

```text
Thêm 3 màu diffEasy, diffMedium, diffHard vào bảng màu ở mục 4 của docs/UPGRADE.md, nhóm Giao diện, kèm ghi chú "chỉ dùng cho chữ độ khó trên nền sáng".
```
