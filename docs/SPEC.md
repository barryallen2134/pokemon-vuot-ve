# Workflow vibe code: game thu phục và vuốt ve Pokémon

Game web 2D pixel: gặp 14 Pokémon hoang dã, làm quen bằng động tác tay, ném bóng thu phục, rồi mang về nhà vuốt ve. Bản đầu chơi bằng bàn phím và nút bấm. Khi có model Teachable Machine, nhóm thêm một file có sẵn ở cuối tài liệu và điền link model, không sửa các màn chơi.

**Cách dùng file này:** lưu vào dự án thành `docs/SPEC.md`. Các prompt bên dưới đều bảo AI đọc file đó, nên không phải dán lại luật chơi mỗi lần.

**Bản nâng cấp:** game đã được nâng cấp theo `docs/UPGRADE.md` (14 Pokémon, canvas 960×540, đồng cỏ 2.5D cuộn ngang, phòng tối đa 6 con kèm album, save phiên bản 2). Các mục 1–4 dưới đây đã cập nhật theo UPGRADE. Mục 5 giữ nguyên các prompt của bản đầu để tham khảo; khi hai file khác nhau, UPGRADE thắng.

## Mục lục

1. [Tổng quan](#1-tổng-quan)
2. [Luật chơi](#2-luật-chơi)
3. [Sprite từ PMDCollab](#3-sprite-từ-pmdcollab)
4. [Chỗ chừa cho Teachable Machine](#4-chỗ-chừa-cho-teachable-machine)
5. [Các bước vibe code](#5-các-bước-vibe-code)
6. [Nhúng Teachable Machine sau này](#6-nhúng-teachable-machine-sau-này)
7. [Lỗi hay gặp và checklist demo](#7-lỗi-hay-gặp-và-checklist-demo)

## 1. Tổng quan

### Vòng chơi

1. **Đồng cỏ:** 14 con đi lại tự do trên đồng cỏ rộng gấp đôi màn hình, kéo chuột hoặc phím mũi tên để cuộn ngang. Người chơi bấm vào một con để tiếp cận.
2. **Làm quen:** động tác nó thích làm thanh tin tưởng tăng, động tác nó ghét làm thanh giảm. Về 0 thì nó bỏ chạy.
3. **Ném bóng:** khi tin tưởng từ 60 trở lên, bấm "Lấy bóng", nắm tay rồi xòe tay để ném.
4. **Ở nhà:** tối đa 6 con đã bắt sống trong phòng, các con khác nằm trong Album và đổi vào phòng được. Vuốt ve để xem biểu cảm và tăng điểm thân thiết. Đủ 3 tim / 5 tim thì cho tiến hóa (xem `docs/TIEN-HOA.md`).

### Lựa chọn kỹ thuật

| Phần | Dùng gì | Lý do |
| --- | --- | --- |
| Khung dự án | Vite + TypeScript | Chạy ngay bằng `npm run dev`, TypeScript giúp AI ít viết sai tên |
| Game | Phaser 3 | Có sẵn spritesheet, animation, chuyển màn |
| Khung hình | Canvas 960×540, `Scale.FIT` | Vừa khít màn hình, giữ tỉ lệ 16:9; sprite phóng theo số nguyên (xem `src/config/view.ts`) |
| Giao diện | HTML/CSS đặt trên canvas | Nút, thanh điểm và khung webcam dễ làm và nét hơn |
| Font | VT323 (Google Fonts) | Kiểu pixel, có dấu tiếng Việt |
| Lưu tiến trình | localStorage, save phiên bản 3 | Không cần server hay tài khoản; save phiên bản 1 và 2 tự chuyển lên |
| Nhận diện tay | Bàn phím trước, Teachable Machine sau | Hai nguồn dùng chung một giao diện code |

## 2. Luật chơi

### Động tác

Có 6 nhãn, khớp 6 class của model "Vuốt Pokemon v3" (đã bỏ `xoa_dau`, xem `docs/NANG-CAP-NHA.md` mục 2). Tên class trên Teachable Machine khác nhãn thì đổi qua `classMap` trong `src/config/teachable.ts`.

| Nhãn | Động tác | Dáng tay trước webcam | Phím tạm |
| --- | --- | --- | --- |
| `gai_cam` | Gãi cằm | Lòng bàn tay ngửa, các ngón cong như móc | 1 |
| `choc_ma` | Chọc má | Chỉ giơ ngón trỏ, hướng ngang | 2 |
| `om_ma` | Ôm má | Hai tay khum như nâng khuôn mặt | 3 |
| `cung_tay` | Cụng tay, cầm bóng | Nắm đấm hướng vào camera | 4 |
| `xoe_tay` | Xòe tay, thả bóng | Lòng bàn tay hướng vào camera, ngón chỉ lên | 5 |
| `khong_lam_gi` | Nghỉ | Hạ tay xuống hoặc để tay ra ngoài khung | Thả phím |

### 14 Pokémon

| Pokémon | Số | Tính cách | Thích | Ghét | Ngoài đồng cỏ | Độ khó |
| --- | --- | --- | --- | --- | --- | --- |
| Eevee | 0133 | Nhút nhát, quấn người | `om_ma` | `choc_ma` | Nấp sau bụi cỏ, ló ra | Dễ |
| Psyduck | 0054 | Ngơ ngác | `choc_ma` | `om_ma` | Đứng yên, phản ứng trễ 1 giây | Dễ |
| Jigglypuff | 0039 | Điệu, hay dỗi | `choc_ma` | `gai_cam` | Nhảy tưng tưng một chỗ | Dễ |
| Pikachu | 0025 | Năng động | `gai_cam` | `choc_ma` | Chạy nhanh, đổi hướng liên tục | Vừa |
| Charmander | 0004 | Háo thắng | `cung_tay` | `gai_cam` | Đi tuần qua lại | Vừa |
| Snorlax | 0143 | Lười | `gai_cam` | `cung_tay` | Ngủ chắn giữa đường | Vừa |
| Gengar | 0094 | Tinh nghịch | `cung_tay` | `om_ma` | Hiện 4 giây, ẩn 2 giây | Khó |
| Bulbasaur | 0001 | Hiền, thích phơi nắng | `gai_cam` | `cung_tay` | Ngồi sưởi nắng, thỉnh thoảng đi chậm | Dễ |
| Squirtle | 0007 | Nghịch, thích thể hiện | `cung_tay` | `om_ma` | Đi quanh bờ ao | Dễ |
| Togepi | 0175 | Em bé, mau khóc | `om_ma` | `cung_tay` | Lạch bạch đi theo con gần nhất | Dễ |
| Piplup | 0393 | Kiêu hãnh | `om_ma` | `choc_ma` | Đi oai vệ, lâu lâu dừng tạo dáng | Vừa |
| Meowth | 0052 | Tinh ranh, mê đồ lấp lánh | `gai_cam` | `om_ma` | Chạy đến các điểm lấp lánh trên cỏ | Vừa |
| Mimikyu | 0778 | Cô đơn, muốn được ôm | `om_ma` | `choc_ma` | Đứng dưới bóng cây, lùi lại khi chuột đến gần | Vừa |
| Mew | 0151 | Ham chơi, bí ẩn | `choc_ma` | `gai_cam` | Bay lượn hình số 8 | Khó |

Không hiện sẵn động tác thích hay ghét. Người chơi đoán qua biểu cảm. Tính cả 14 con, mỗi động tác vuốt ve có 3–4 con thích và 3–4 con ghét. Động tác thích luôn ra biểu cảm vui, động tác ghét ra biểu cảm giận hoặc lo. Mỗi cách di chuyển ngoài đồng cỏ là một file trong `src/behaviors/`.

### Biểu cảm

Mỗi ô gồm **chân dung + animation**, đúng tên file trên PMDCollab.

| Pokémon | `gai_cam` | `choc_ma` | `om_ma` | `cung_tay` |
| --- | --- | --- | --- | --- |
| Eevee | Joyous + Laying | Angry + Rotate | Inspired + Hop | Worried + LookUp |
| Psyduck | Stunned + Idle | Happy + Pose | Dizzy + Rotate | Determined + Charge |
| Jigglypuff | Angry + Withdraw | Joyous + Hop | Inspired + Rotate | Surprised + TumbleBack |
| Pikachu | Happy + Nod | Surprised + Shock | Teary-Eyed + Sit | Determined + Charge |
| Charmander | Angry + Rotate | Shouting + Attack | Teary-Eyed + Sit | Joyous + Hop |
| Snorlax | Joyous + Sleep | Stunned + Idle | Sigh + Idle | Angry + Stomp |
| Gengar | Happy + Nod | Determined + Swing | Worried + Sink | Joyous + Hop |
| Bulbasaur | Joyous + Hop | Surprised + Shake | Inspired + Sit | Worried + Cringe |
| Squirtle | Inspired + LookUp | Angry + Rotate | Worried + Withdraw | Joyous + Pose |
| Togepi | Inspired + Appeal | Surprised + Hop | Joyous + Dance | Crying + Hurt |
| Piplup | Happy + Nod | Angry + Attack | Joyous + Pose | Determined + Charge |
| Meowth | Joyous + Laying | Surprised + Hop | Angry + Swing | Determined + MultiStrike |
| Mimikyu | Stunned + Idle | Angry + Strike | Joyous + Hop | Determined + Charge |
| Mew | Angry + Cringe | Joyous + Twirl | Inspired + Float | Surprised + TumbleBack |

Khi không có động tác: chân dung Normal + Idle. Riêng Snorlax: Normal + Sleep.

### Con số cân bằng

Đặt tất cả trong `src/config/balance.ts` để chỉnh mà không phải tìm trong code. Riêng thời gian nghỉ 1,5 giây nằm trong `TUNING` của `src/gesture/engine.ts`.

| Quy tắc | Giá trị |
| --- | --- |
| Tin tưởng lúc gặp | 30 trên 100 |
| Động tác thích | +20 (Snorlax +12) |
| Động tác bình thường | +5 |
| Động tác ghét | −20 |
| Nghỉ giữa hai lần tính điểm | 1,5 giây |
| Mức được lấy bóng | 60 |
| Tỉ lệ bắt được | tăng đều từ mốc 60 tới 100: Dễ 65% → 100%, Vừa 50% → 95%, Khó 30% → 85% (bảng dưới). Mỗi lần trượt trong cùng lần gặp, lần ném sau cộng thêm 15% |
| Mew (huyền thoại) | mỗi lần ném 5% từ tin tưởng 60 trở lên, không cộng khi trượt, tối đa 5% (docs/TI-LE-BAT-MEW-5.md) |
| Ném trượt | −5 tin tưởng; còn bóng thì ném tiếp ngay, kể cả khi tụt dưới 60. Bấm "Quay lại vuốt ve" thì phải lên lại 60 mới lấy bóng được |
| Số bóng mỗi lần gặp | 3, hết bóng thì nó bỏ đi |
| Con bỏ chạy quay lại sau | 20 giây |
| Thân thiết ở nhà | từ 0 đến 100; thích +5, bình thường +2, ghét −3; mỗi 20 điểm là một tim |
| Tiến hóa | cấp 2 mở ở 3 tim, cấp 3 mở ở 5 tim; Eevee chọn 1 trong 8 dạng ở 5 tim; cấp tối đa thì không tiến hóa (`src/config/evolution.ts`, `docs/TIEN-HOA.md`) |
| Số con trong phòng | tối đa 6; con mới bắt tự vào phòng nếu còn chỗ, không thì nằm trong Album |

**Cơ hội bắt** (chi tiết và lý do ở `docs/TI-LE-BAT.md`; con số trong `BALANCE.catch`, công thức trong `src/logic/catch.ts`):

| Độ khó | Tin tưởng 60 | 70 | 80 | 90 | 100 |
| --- | --- | --- | --- | --- | --- |
| Dễ | 65% | 74% | 83% | 91% | 100% |
| Vừa | 50% | 61% | 73% | 84% | 95% |
| Khó | 30% | 44% | 57% | 71% | 85% |

- Dưới 60 (sau khi ném trượt) cơ hội giảm dần theo tin tưởng: bằng cơ hội ở mốc 60 × tin tưởng ÷ 60.
- Ném liên tục đủ 3 bóng từ mốc 60 thì bắt được trong cả lần gặp: Dễ 99%, Vừa 94%, Khó 82%. Từ 100 thì gần như chắc.
- Dưới thanh tin tưởng có dòng "Cơ hội bắt: Thấp / Vừa / Cao / Gần như chắc" (dưới 60 khi đang vuốt ve: "cần tin tưởng 60"). `?debug=1` thêm số phần trăm.
- Kết quả được tung trước khi bóng lắc. Bắt được thì lắc 3 lần rồi "tách"; trượt thì lắc 1–3 lần, trượt càng sát lắc càng nhiều.

### Cỡ sprite, khung nhìn và lưu tiến trình

- Canvas 960×540, đồng cỏ rộng 1920. Cỡ phóng sprite luôn là số nguyên: đồng cỏ 3, 4 hoặc 5 theo xa gần (`depthScale`), trong phòng 4, làm quen và con đang chọn ở nhà 6, chân dung 4. Bảng đầy đủ ở mục 3 của `docs/UPGRADE.md`.
- `y` của mỗi con là chỗ chân chạm đất (`groundY`). Xa gần, bóng đổ và thứ tự vẽ đều tính từ số này.
- Nền đồng cỏ gồm nhiều lớp trôi theo tốc độ khác nhau khi cuộn, bảng màu ban ngày trong `src/config/palette.ts`. Mọi hình nền vẽ một lần lúc tải, không vẽ lại mỗi khung hình.
- Save phiên bản 3 có thêm `forms` (dạng tiến hóa của từng con; bản cũ thiếu thì coi như chưa tiến hóa, không tăng phiên bản). `?debug=1` dùng bản lưu riêng `pokemon-vuot-ve:save:debug`.
- Save phiên bản 3 có thêm quà trang trí (món đã mở, món đặt ở từng ô); mở bản v1 hoặc v2 thì các món đã đủ tim được mở luôn. Save phiên bản 2 có thêm danh sách con trong phòng. Save phiên bản 1 (7 con) mở được: giữ con đã bắt và thân thiết, tự xếp tối đa 6 con vào phòng; người đã bắt đủ 7 con cũ thấy 7/14 và không hiện màn chúc mừng.

### Giao diện màn Làm quen

Chi tiết ở `docs/FIX-ENCOUNTER.md`, file đó thắng SPEC và UPGRADE ở phần này.

- Pokémon đứng giữa màn hình trên ụ cỏ, `groundY` 340 (`ENCOUNTER_SPOT`). Không bảng nào che Pokémon, ụ cỏ hoặc bóng đang cầm.
- Năm khối: trạng thái (tên · độ khó, bóng còn lại, thanh tin tưởng, tính cách) ở góc trái trên; nút âm thanh và "Rời đi" ở góc phải trên; chân dung biểu cảm ở góc trái dưới; khung lời dẫn ở giữa phía dưới; khung động tác ở góc phải dưới. Vị trí chỉ sửa trong `src/config/encounterLayout.ts`.
- Mốc 60 là hình quả bóng trên thanh tin tưởng. Mỗi bước có một lời dẫn và tối đa một nút vàng trong khung lời dẫn. Bắt được hoặc bỏ chạy thì kết quả hiện ngay trong khung lời dẫn.
- Khung động tác nằm trong canvas và phóng cùng canvas, nên canvas không đổi cỡ khi vào màn. Khung chỉ dùng chữ cho người chơi (tên tiếng Việt, "Nghỉ"); nhãn gốc và phần trăm chỉ hiện ở `?lab=1`. Lúc nhắm, nút 4 và 5 sáng, nút 1–3 mờ.

## 3. Sprite từ PMDCollab

Kho [SpriteCollab](https://github.com/PMDCollab/SpriteCollab) có đủ 16 chân dung cảm xúc và các animation trong bảng trên cho cả 14 con. Kho này **chỉ có nhân vật**. Nền cỏ, phòng, bóng và trái tim phải tự vẽ bằng code hoặc lấy từ bộ tile miễn phí khác.

### Vị trí file

`XXXX` là số ở bảng 14 Pokémon.

| Cần gì | Đường dẫn trong kho |
| --- | --- |
| Chân dung 40×40 px | `portrait/XXXX/Happy.png` |
| Animation cả người | `sprite/XXXX/Walk-Anim.png` |
| Kích thước và thời lượng khung hình | `sprite/XXXX/AnimData.xml` |
| Tên người vẽ | `portrait/XXXX/credits.txt`, `sprite/XXXX/credits.txt` |

Link tải trực tiếp có dạng:

```text
https://raw.githubusercontent.com/PMDCollab/SpriteCollab/master/portrait/0025/Happy.png
```

### Cách đọc spritesheet

Xem thêm [mô tả định dạng](https://wiki.pmdo.pmdcollab.org/PMD_Sprite_Format).

- Mỗi animation có kích thước khung riêng. Ví dụ Pikachu: Walk 32×40, Idle 40×56, Hop 40×88. Phải đọc từ `AnimData.xml`, không gán cứng một cỡ.
- Cột là các khung hình theo thời gian. Hàng là hướng nhìn, có 8 hàng hoặc chỉ 1 hàng.
- Thứ tự 8 hàng từ trên xuống: xuống, xuống-phải, phải, lên-phải, lên, lên-trái, trái, xuống-trái.
- `Duration` tính theo 1/60 giây. Duration 30 là 0,5 giây.
- Thẻ `CopyOf` nghĩa là animation đó dùng lại ảnh của animation khác.
- Bỏ qua các file `-Offsets.png` và `-Shadow.png`.

**Animation không con nào thiếu:** Idle, Walk, Sleep, Hurt, Attack, Charge, Swing, Double, Rotate, Hop. Snorlax, Psyduck, Togepi và Mimikyu có ít animation hơn các con khác. Khi đổi bảng biểu cảm cho các con này, hãy chọn trong nhóm trên (Togepi có thêm Appeal, Dance; Mimikyu có thêm Shoot, Strike). File chân dung tên kết thúc bằng `^`, như `Happy^.png`, là bản cho hướng ngược lại, bỏ qua.

### Ghi nguồn là bắt buộc

Trang [sprites.pmdcollab.org](https://sprites.pmdcollab.org/) cho dùng miễn phí trong fangame nếu ghi tên người vẽ và không dùng cho mục đích thương mại. Giấy phép của kho là [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/).

- Trong `credits.txt`, nhiều người vẽ chỉ hiện mã số Discord. Tra tên ở `credit_names.txt` tại thư mục gốc của kho, hoặc dùng chế độ Credits trên trang web để tạo sẵn danh sách.
- Nhiều hình gốc do Chunsoft làm cho game Pokémon Mystery Dungeon. Màn Credits nên có câu: "Đồ án học tập phi thương mại. Pokémon thuộc Nintendo, Creatures, GAME FREAK."

## 4. Chỗ chừa cho Teachable Machine

Màn chơi không biết động tác đến từ bàn phím hay webcam. Nhờ vậy, thay nguồn động tác không ảnh hưởng đến game.

```text
KeyboardSource  (phím 1-5, dùng ngay) ──┐
                                        ├──> GestureEngine ──> Các màn chơi
TeachableSource (webcam, cắm sau)     ──┘    lọc độ tin cậy     chỉ nghe onPet
                                             chống nhấp nháy    và onThrow
                                             nhận ra cú ném
```

### Cấu trúc thư mục

```text
public/assets/pmd/        sprite tải về từ PMDCollab
public/model/             để trống, sau này bỏ model vào đây nếu muốn chạy offline
scripts/fetch-assets.mjs  tải sprite và đọc AnimData.xml
src/config/pokemon.ts     14 con: thích, ghét, bảng biểu cảm
src/config/balance.ts     các con số cân bằng
src/config/view.ts        canvas, cỡ phóng sprite, depthScale
src/config/palette.ts     bảng màu ban ngày
src/config/meadowLayout.ts, roomLayout.ts  bố cục đồng cỏ và phòng
src/config/encounterLayout.ts  vị trí các khối màn Làm quen (có test không che nhau)
src/behaviors/            cách di chuyển ngoài đồng cỏ của từng con
src/config/teachable.ts   link model, để trống lúc đầu
src/gesture/              types, engine, keyboardSource, teachableSource, index, labels (tên tiếng Việt)
src/scenes/               Boot, SpriteLab, Meadow, Encounter, Home, Credits
src/ui/                   thanh điểm, chân dung, khung webcam
src/state/save.ts         lưu tiến trình (saveData.ts: phiên bản và chuyển save cũ)
```

### Hai file cần giữ nguyên

Chép nguyên hai file này vào dự án và không cho AI tự đổi.

```ts
// src/gesture/types.ts
export const LABELS = [
  'gai_cam', 'choc_ma', 'om_ma',
  'cung_tay', 'xoe_tay', 'khong_lam_gi',
] as const;
export type GestureLabel = (typeof LABELS)[number];

export interface Prediction {
  label: GestureLabel;
  confidence: number; // 0 đến 1
  at: number;         // performance.now()
}

export interface GestureSource {
  start(onPrediction: (p: Prediction) => void): Promise<void>;
  stop(): void;
}
```

```ts
// src/gesture/engine.ts
import type { GestureLabel, Prediction } from './types';

export const TUNING = {
  threshold: 0.8,     // độ tin cậy tối thiểu
  petHoldMs: 500,     // giữ bao lâu mới tính là vuốt ve
  petCooldownMs: 1500,
  throwHoldMs: 200,   // ném cần nhanh hơn vuốt ve
  throwWindowMs: 1200, // từ lúc nắm tay đến lúc xòe tay
};

export class GestureEngine {
  onPet: (label: GestureLabel) => void = () => {};
  onThrow: () => void = () => {};
  private mode: 'pet' | 'throw' = 'pet';
  private current: GestureLabel = 'khong_lam_gi';
  private since = 0;
  private lastPetAt = -Infinity;
  private lastFistAt = -Infinity;

  setMode(mode: 'pet' | 'throw') {
    this.mode = mode;
    this.current = 'khong_lam_gi';
    this.lastFistAt = -Infinity;
  }

  push(p: Prediction) {
    const label = p.confidence >= TUNING.threshold ? p.label : 'khong_lam_gi';
    if (label !== this.current) {
      this.current = label;
      this.since = p.at;
    }
    const held = p.at - this.since;
    if (this.mode === 'pet') this.checkPet(label, held, p.at);
    else this.checkThrow(label, held, p.at);
  }

  private checkPet(label: GestureLabel, held: number, at: number) {
    if (label === 'khong_lam_gi' || label === 'xoe_tay') return;
    if (held < TUNING.petHoldMs) return;
    if (at - this.lastPetAt < TUNING.petCooldownMs) return;
    this.lastPetAt = at;
    this.onPet(label);
  }

  private checkThrow(label: GestureLabel, held: number, at: number) {
    if (held < TUNING.throwHoldMs) return;
    if (label === 'cung_tay') this.lastFistAt = at;
    if (label === 'xoe_tay' && this.since - this.lastFistAt <= TUNING.throwWindowMs) {
      this.lastFistAt = -Infinity;
      this.onThrow();
    }
  }
}
```

Chế độ `throw` chỉ bật sau khi bấm "Lấy bóng". Nhờ vậy, nắm tay lúc làm quen là cụng tay, còn nắm tay lúc ném là cầm bóng.

## 5. Các bước vibe code

> Đây là các prompt của bản đầu (7 con, canvas 480×270). Các bước nâng cấp nằm ở mục 5 của `docs/UPGRADE.md`.

Làm lần lượt 9 bước, mỗi bước một prompt. Chỉ sang bước sau khi phần **Kiểm tra** đạt, rồi commit. Prompt dùng được với Claude Code, Cursor hoặc công cụ tương tự.

### Bước 1: Khởi tạo dự án

Tạo thư mục trống, bỏ `docs/SPEC.md` vào, rồi dán:

```text
Đọc docs/SPEC.md. Tạo dự án Vite + TypeScript + Phaser 3 (phaser@3) theo đúng cấu trúc thư mục trong SPEC.
- Canvas 480x270, pixelArt: true, phóng to theo số nguyên cho vừa màn hình.
- Giao diện là lớp HTML/CSS đặt trên canvas, font VT323 có tiếng Việt.
- vite.config: base './' để deploy thư mục con không lỗi.
- Chép nguyên văn types.ts và engine.ts từ SPEC.
- Tạo pokemon.ts và balance.ts từ các bảng trong SPEC, không tự đổi số.
- Tạo AGENTS.md ghi luật: luôn đọc SPEC trước; không sửa types.ts và engine.ts; màn chơi không được gọi trực tiếp bàn phím để nhận động tác, webcam hay Teachable Machine; mọi con số cân bằng nằm trong src/config, trừ TUNING trong engine.ts.
Chưa làm gameplay. Chỉ cần màn Boot hiện tên game.
```

**Kiểm tra:** `npm run dev` mở được, chữ có dấu hiện đúng, `npm run build` không lỗi.

### Bước 2: Tải sprite

```text
Đọc docs/SPEC.md. Viết scripts/fetch-assets.mjs (Node 18+, không cài thêm thư viện nếu được).
- Với 7 Pokémon trong SPEC, tải từ https://raw.githubusercontent.com/PMDCollab/SpriteCollab/master/
- Chân dung: Normal và mọi cảm xúc có trong bảng biểu cảm của con đó.
- Animation: Idle, Walk, Sleep, Hurt, Hop, Rotate và mọi animation trong bảng biểu cảm, chỉ lấy file -Anim.png.
- Đọc AnimData.xml, xử lý CopyOf, ghi public/assets/pmd/manifest.json gồm: frameWidth, frameHeight, durations, số cột, số hàng (tính từ kích thước ảnh PNG).
- Tải credits.txt của sprite và portrait từng con, cùng credit_names.txt ở gốc kho. Ghi public/assets/pmd/credits.json với tên người vẽ đã tra từ mã Discord.
- File nào thiếu thì in rõ tên và thoát với mã lỗi, không bỏ qua âm thầm.
Thêm lệnh npm run assets.
```

**Kiểm tra:** chạy `npm run assets` không báo thiếu file. Mở `manifest.json`, Pikachu Walk phải là 32×40, 4 cột, 8 hàng. Commit luôn ảnh vào repo để lúc demo không phụ thuộc mạng.

### Bước 3: Phòng thử sprite

```text
Đọc docs/SPEC.md. Làm scene SpriteLab, mở bằng ?lab=1.
- Chọn Pokémon, animation và hướng (8 hướng) bằng nút.
- Phát animation đúng durations trong manifest (đơn vị 1/60 giây).
- Hiện chân dung bên cạnh, có nút cho từng động tác để xem cặp chân dung + animation trong bảng biểu cảm.
- Viết hàm dùng chung playAnim(sprite, pokemonId, animName, direction). Animation chỉ có 1 hàng thì bỏ qua hướng. Thiếu animation thì dùng Idle và console.warn.
- Canh sprite theo tâm khung để đổi animation khác cỡ không bị giật vị trí.
```

**Kiểm tra:** bấm đủ 7 con × 4 động tác. Hướng "phải" phải nhìn sang phải. Biểu cảm nào không hợp thì sửa trong `pokemon.ts` và trong bảng của SPEC ngay ở bước này.

### Bước 4: Nguồn động tác tạm

```text
Đọc docs/SPEC.md. Làm phần nhập động tác theo SPEC.
- keyboardSource.ts: implement GestureSource. Giữ phím 1-5 hoặc giữ nút trên màn hình thì phát Prediction mỗi 100 ms với confidence 1; không giữ gì thì phát khong_lam_gi.
- src/config/teachable.ts: export const TEACHABLE = { modelUrl: '' }.
- src/gesture/index.ts: hàm createGestureSource(). modelUrl trống thì trả về KeyboardSource. Để sẵn nhánh cho TeachableSource, hiện tại ném lỗi "Chưa cài TeachableSource".
- Nếu tạo nguồn webcam hoặc start() bị lỗi, gọi stop() rồi tự chuyển về KeyboardSource và hiện thông báo.
- UI góc phải dưới: khung 160x160 có id webcam-slot, ghi "Chưa có model, đang dùng bàn phím". Bên dưới hiện nhãn hiện tại và thanh độ tin cậy.
- Viết test bằng vitest cho GestureEngine: giữ 400 ms không tính; giữ 2500 ms tính 2 lần; confidence 0.7 không tính; nắm rồi xòe thì ném; nắm, chờ 1,5 giây rồi xòe thì không ném; chỉ xòe thì không ném.
```

**Kiểm tra:** 6 test đều đạt. Giữ phím 1, nhãn hiện `gai_cam`.

### Bước 5: Màn Ở nhà

```text
Đọc docs/SPEC.md. Làm scene Home.
- Phòng pixel top-down vẽ bằng code: sàn gỗ, thảm, cửa sổ, giường. Không dùng ảnh ngoài.
- Pokémon đã bắt đi lại trong phòng bằng Walk, thỉnh thoảng đứng Idle.
- Bấm vào một con để chọn: nó ra giữa thảm, quay mặt xuống, hiện chân dung phóng 3 lần, tên và số tim.
- engine.onPet: đổi chân dung + animation theo bảng biểu cảm trong 2 giây rồi về bình thường. Cộng trừ thân thiết theo balance.ts. Hiệu ứng: tim khi thích, dấu giận khi ghét, nốt nhạc khi bình thường, vẽ pixel bằng code.
- ?debug=1 thì có sẵn cả 7 con.
- Nút "Ra đồng cỏ".
```

**Kiểm tra:** mở `?debug=1`, vuốt từng con bằng phím 1 đến 5, mỗi động tác ra biểu cảm khác nhau. Đến đây nhóm đã có bản demo được.

### Bước 6: Màn Đồng cỏ

```text
Đọc docs/SPEC.md. Làm scene Meadow.
- Nền cỏ pixel vẽ bằng code: cỏ, hoa, bụi rậm, cây, đường mòn. Dùng seed cố định để bản đồ không đổi mỗi lần tải.
- 7 con hoang dã di chuyển theo cột "Ngoài đồng cỏ" trong SPEC. Con đã bắt không xuất hiện nữa.
- Con thấp hơn trên màn hình vẽ đè lên con cao hơn (depth theo y). Không đi ra ngoài biên hay xuyên qua cây.
- Rê chuột thì hiện tên, bấm thì chuyển sang scene Encounter với con đó. Gengar lúc ẩn không bấm được.
- Góc trên hiện "Đã thu phục x/7" và nút "Về nhà".
```

**Kiểm tra:** 7 con di chuyển khác nhau, không con nào kẹt hoặc biến mất ngoài biên sau 2 phút.

### Bước 7: Làm quen và ném bóng

```text
Đọc docs/SPEC.md. Làm scene Encounter theo SPEC, dùng máy trạng thái: petting, aiming, throwing, shaking, caught, escaped.
- petting: engine.setMode('pet'). Thanh tin tưởng bắt đầu từ 30. Mỗi onPet đổi biểu cảm và cộng trừ theo balance.ts. Không hiện chữ thích hay ghét.
- Tin tưởng từ 60: sáng nút "Lấy bóng" (phím B). Bấm thì sang aiming và engine.setMode('throw').
- aiming: hướng dẫn "Nắm tay rồi xòe tay để ném". Có nút quay lại vuốt ve.
- onThrow: bóng bay theo đường cong, con vật thu vào bóng, tung kết quả theo công thức trong SPEC, bóng lắc 1–3 lần (bắt được thì 3 lần) rồi ra kết quả.
- Thành công: ăn mừng, thêm vào bộ sưu tập, nút "Về nhà". Trượt: trừ 5 tin tưởng, trừ 1 bóng; còn bóng thì ném tiếp ngay (docs/TI-LE-BAT.md).
- Tin tưởng về 0 hoặc hết 3 bóng: nó chạy khỏi màn hình, 20 giây sau mới xuất hiện lại ở đồng cỏ.
- Trong throwing và shaking phải bỏ qua mọi động tác.
- Rời màn thì đặt lại onPet, onThrow và engine.setMode('pet').
- Tách công thức tin tưởng và tỉ lệ bắt thành hàm thuần, viết test.
Bóng vẽ pixel bằng code.
```

**Kiểm tra:** với bàn phím, giữ 4 rồi nhanh chóng giữ 5 để ném. Thử đủ ba kết cục: bắt được, trượt, bỏ chạy. Thử Snorlax (tăng chậm) và Charmander (thích cụng tay).

### Bước 8: Lưu tiến trình, âm thanh, Credits

```text
Đọc docs/SPEC.md rồi làm các phần sau.
- save.ts: lưu bộ sưu tập và thân thiết vào localStorage, bọc try/catch, có số phiên bản. Nút "Chơi lại từ đầu" có hỏi xác nhận bằng hộp thoại trong game.
- Hiệu ứng 8-bit tạo bằng Web Audio: vuốt thích, vuốt ghét, ném, lắc, bắt được. Nhạc nền Littleroot Town phát từ file MIDI qua Web Audio, ghi nguồn trong Credits, tắt được bằng MUSIC.enabled. Không dùng tiếng kêu từ game gốc. Nút âm có 3 trạng thái: bật, tắt nhạc, tắt (docs/POKEPAT-NHAC.md).
- Màn Credits đọc credits.json, liệt kê người vẽ theo từng Pokémon, link https://sprites.pmdcollab.org và giấy phép CC BY-NC 4.0, kèm câu phi thương mại trong SPEC.
- Màn mở đầu: Bắt đầu, Hướng dẫn động tác, Credits.
- Thu phục đủ 7 con thì hiện màn chúc mừng.
```

**Kiểm tra:** tải lại trang không mất tiến trình. Credits có đủ 7 con.

### Bước 9: Đưa lên mạng

```text
Thêm GitHub Actions build và deploy lên GitHub Pages khi push vào main. Chạy test trước khi deploy. Kiểm tra mọi đường dẫn asset dùng import.meta.env.BASE_URL.
```

**Kiểm tra:** mở link trên máy khác, ảnh hiện đủ. Link phải là `https`, vì trình duyệt chỉ cho dùng webcam trên `https` hoặc `localhost`.

## 6. Nhúng Teachable Machine sau này

Khi có model, nhóm chỉ thêm một file, mở nhánh đã chừa sẵn và điền một link.

1. Trên Teachable Machine, chọn **Image Project**, loại Standard. Tạo đúng 7 class với tên ở bảng Động tác, viết thường, có gạch dưới.
2. Thu khoảng 200–300 ảnh mỗi class, đủ các thành viên, đổi nền, ánh sáng và tay trái/phải. Giữ riêng ảnh của một người để test.
3. Train, chọn **Export Model**, mục **Tensorflow.js**, rồi **Upload my model**. Chép link dạng `https://teachablemachine.withgoogle.com/models/MA_MODEL/`.
4. Tạo file `src/gesture/teachableSource.ts` bên dưới.
5. Trong `src/gesture/index.ts`, import `TeachableSource` và thay dòng ném lỗi bằng:

   ```ts
   return new TeachableSource(TEACHABLE.modelUrl, document.getElementById('webcam-slot')!);
   ```

6. Dán link vào `modelUrl` trong `src/config/teachable.ts`.

```ts
// src/gesture/teachableSource.ts
import { LABELS } from './types';
import type { GestureLabel, GestureSource, Prediction } from './types';

const SCRIPTS = [
  'https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@1.3.1/dist/tf.min.js',
  'https://cdn.jsdelivr.net/npm/@teachablemachine/image@0.8.3/dist/teachablemachine-image.min.js',
];

function loadScript(src: string): Promise<void> {
  if (document.querySelector(`script[src="${src}"]`)) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = () => resolve();
    s.onerror = () => { s.remove(); reject(new Error(`Không tải được ${src}`)); };
    document.head.appendChild(s);
  });
}

export class TeachableSource implements GestureSource {
  private webcam: any;
  private running = false;
  private modelUrl: string;
  private container: HTMLElement;

  constructor(modelUrl: string, container: HTMLElement) {
    this.modelUrl = modelUrl;
    this.container = container;
  }

  async start(onPrediction: (p: Prediction) => void) {
    for (const src of SCRIPTS) await loadScript(src);
    const tmImage = (window as any).tmImage;
    const base = this.modelUrl.replace(/\/?$/, '/');
    const model = await tmImage.load(base + 'model.json', base + 'metadata.json');

    const names: string[] = model.getClassLabels();
    const missing = LABELS.filter((l) => !names.includes(l));
    if (missing.length) throw new Error(`Model thiếu nhãn: ${missing.join(', ')}`);

    this.webcam = new tmImage.Webcam(224, 224, true); // true = lật như gương
    await this.webcam.setup();
    await this.webcam.play();
    this.container.replaceChildren(this.webcam.canvas);
    this.running = true;

    const loop = async () => {
      if (!this.running) return;
      this.webcam.update();
      const result: { className: string; probability: number }[] =
        await model.predict(this.webcam.canvas);
      if (!this.running) return;
      const best = result.reduce((a, b) => (b.probability > a.probability ? b : a));
      onPrediction({
        label: best.className as GestureLabel,
        confidence: best.probability,
        at: performance.now(),
      });
      setTimeout(loop, 80); // khoảng 10 lần mỗi giây
    };
    loop();
  }

  stop() {
    this.running = false;
    this.webcam?.stop();
    this.container.replaceChildren();
  }
}
```

File này dùng thư viện chính thức [@teachablemachine/image](https://npmjs.com/package/@teachablemachine/image). Phần code đã qua kiểm tra kiểu TypeScript, nhưng chưa chạy với model thật vì nhóm chưa có model.

**Chạy không cần mạng:** khi export, chọn **Download** thay vì Upload, giải nén vào `public/model/` và đặt `modelUrl: './model/'`. Hai script CDN cũng cần tải về và đổi đường dẫn.

**Chỉnh sau khi gắn model:** sửa trong `TUNING` của `engine.ts`. Đây là ngoại lệ duy nhất của luật không sửa file này.

| Hiện tượng | Chỉnh |
| --- | --- |
| Biểu cảm nhảy loạn | Tăng `threshold` lên 0,9 hoặc `petHoldMs` lên 700 |
| Làm đúng mà game không nhận | Giảm `threshold` xuống 0,75, sau đó thu thêm ảnh |
| Ném hay bị hụt | Tăng `throwWindowMs` lên 1500 |
| Hay nhầm hai động tác với nhau | Thu thêm ảnh cho hai class đó, không chỉnh số |

## 7. Lỗi hay gặp và checklist demo

| Lỗi | Nguyên nhân thường gặp | Câu nhắc AI |
| --- | --- | --- |
| Sprite bị cắt đôi hoặc trượt khung | Dùng chung một cỡ khung | "Đọc frameWidth và frameHeight từ manifest cho từng animation" |
| Hình bị mờ | Trình duyệt làm mịn ảnh | "Bật pixelArt và image-rendering: pixelated, chỉ phóng theo số nguyên" |
| Chạy máy mình được, lên mạng mất ảnh | Đường dẫn bắt đầu bằng `/` | "Dùng import.meta.env.BASE_URL" |
| Một lần vuốt tính điểm nhiều lần | Đổi màn nhưng không gỡ sự kiện cũ | "Khi scene shutdown, đặt lại onPet và onThrow" |
| AI sửa lan sang phần đang chạy tốt | Prompt quá rộng | "Chỉ sửa file X, giải thích nguyên nhân trước khi sửa" |

### Trước khi demo

- [ ] Chơi trọn vẹn từ đồng cỏ đến ở nhà trên đúng máy sẽ demo
- [ ] Trình duyệt đã được cấp quyền webcam
- [ ] Ánh sáng và nền ở chỗ demo đã thử với model
- [ ] Bàn phím vẫn chơi được nếu webcam hỏng
- [ ] Có bản lưu đã bắt vài con, hoặc mở `?debug=1` để vào thẳng màn Ở nhà
- [ ] Màn Credits đủ tên người vẽ
