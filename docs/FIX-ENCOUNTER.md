# Workflow sửa giao diện màn bắt Pokémon

Mục tiêu: Pokémon là trung tâm màn hình, không bảng nào che nó. Người chơi nhìn một lần là biết đang ở bước nào và cần làm gì.

File này viết theo code hiện có trong repo `barryallen2134/pokemon-vuot-ve`, commit `feb4025`.

**Cách dùng:** lưu file này thành `docs/FIX-ENCOUNTER.md`, lưu ảnh mẫu thành `docs/encounter-mock.png`, rồi dán lần lượt các prompt ở mục 4. Với phần giao diện màn Làm quen, file này thay cho SPEC và UPGRADE. Luật chơi và các con số không đổi.

## Mục lục

1. [Đang sai ở đâu](#1-đang-sai-ở-đâu)
2. [Bố cục mới](#2-bố-cục-mới)
3. [Code dùng sẵn](#3-code-dùng-sẵn)
4. [Các bước vibe code](#4-các-bước-vibe-code)
5. [Lỗi hay gặp](#5-lỗi-hay-gặp)
6. [Checklist cuối](#6-checklist-cuối)

## 1. Đang sai ở đâu

| Vấn đề trên màn hình | Nguyên nhân trong code |
| --- | --- |
| Bảng lời dẫn che khoảng 1/3 ụ cỏ Pokémon đang đứng | `buildHud()` đặt bảng rộng 428 px ở góc trái dưới, kéo tới x = 440. Ụ cỏ bắt đầu từ x = 312 |
| Ba bảng chiếm khoảng 36% màn hình, bảng chân dung nửa trống | Bảng chân dung rộng 378 px cho ba dòng chữ ngắn |
| Canvas bị thu nhỏ, bên phải có khoảng trống lớn | `stage.ts` chừa 240 px bên phải cho khung động tác |
| Khung động tác nằm xa, trông như không thuộc game | Khung dùng px thật, không phóng theo canvas |
| Hiện chữ kỹ thuật "Chưa có model", "khong_lam_gi 100%" | `keyboardSource.ts` và `updatePanel()` in thẳng thông tin cho người làm game |
| Sáu nút động tác luôn giống nhau, không biết lúc nào cần nút nào | Khung không biết game đang ở bước vuốt ve hay ném |
| Nút âm thanh nằm lẫn trong bảng Tin tưởng | `muteButton()` được gắn chung bảng |
| Cây bị bảng che, chỉ thấy thân cây thò ra | Vị trí cây trong `buildBackdrop()` trùng hai bảng phía trên |
| Bắt được thì bảng kết quả hiện giữa màn hình, sát quả bóng | `caught()` đặt bảng ở `top: 204px` thay vì dùng khung lời dẫn |

## 2. Bố cục mới

Xem `docs/encounter-mock.png`. Ảnh chỉ dùng để xem vị trí và cỡ các khối. Màu nền, cây, bóng và Pokémon giữ theo game hiện tại.

```text
┌───────────────────────────────────────────────────────────┐
│ ┌ Tên · độ khó   ooo ┐                  [Âm: bật][Rời đi] │
│ │ ███████──●────  35 │                                    │
│ └ Tính cách ─────────┘      POKÉMON                       │
│                             (ở giữa)                      │
│ ┌─────────┐               ╭───────────╮      ┌──────────┐ │
│ │ chân    │               ╰── ụ cỏ ───╯  (o) │ webcam   │ │
│ │ dung    │ ┌──────────────────────────────┐ │ hoặc     │ │
│ │ biểu cảm│ │ Lời dẫn           [Nút chính]│ │ 6 nút    │ │
│ └─────────┘ └──────────────────────────────┘ └──────────┘ │
└───────────────────────────────────────────────────────────┘
(o) là bóng đang cầm, chỉ hiện ở bước ném
```

**Năm quy tắc:**

1. Không bảng nào đè lên Pokémon, ụ cỏ hoặc bóng đang cầm.
2. Mỗi thông tin hiện một chỗ. Mốc 60 là hình quả bóng trên thanh tin tưởng, không cần dòng "vạch 60: lấy bóng".
3. Mỗi bước có một việc chính và tối đa một nút màu vàng trong khung lời dẫn.
4. Chữ dành cho người chơi. Không hiện tên nhãn như `khong_lam_gi`, không nhắc tới model.
5. Canvas dùng trọn cửa sổ. Khung động tác nằm trong canvas và phóng cùng tỉ lệ.

**Từng bước hiện gì:**

| Trạng thái | Lời dẫn | Nút trong khung lời dẫn | Khung động tác |
| --- | --- | --- | --- |
| `petting`, dưới 60 | Thử các động tác và xem biểu cảm của {tên} để đoán bạn ấy thích gì. | Lấy bóng (B), bị khóa | Mờ nút 5 |
| `petting`, từ 60 | **{tên} tin bạn rồi!** Lấy bóng ngay, hoặc vuốt ve thêm để chắc ăn hơn. | Lấy bóng (B), sáng | Mờ nút 5 |
| `aiming` | **Nắm tay rồi xòe tay** Bàn phím: giữ 4, rồi nhanh tay giữ 5. | Quay lại vuốt ve (Esc) | Sáng nút 4 và 5, mờ nút 1–3 |
| `throwing` | **Ném!** | Không có | Mờ toàn bộ |
| `shaking` | **Hồi hộp quá...** | Không có | Mờ toàn bộ |
| Ném trượt, còn bóng | **Trượt rồi!** Lần sau dễ trúng hơn. Sau 1,5 giây về lời dẫn của `aiming` (ném tiếp ngay, docs/TI-LE-BAT.md) | Như `aiming` | Như `aiming` |
| Ném trượt, hết bóng | **Trượt rồi!** {tên} thoát ra khỏi bóng. Rồi sang `escaped` | Không có | Mờ toàn bộ |
| `caught` | **Đã thu phục {tên}!** Bạn ấy đã về nhà bạn (3/14). | Về nhà, Ra đồng cỏ | Ẩn, khung lời dẫn rộng ra |
| `escaped` | **{tên} bỏ chạy rồi!** Bạn ấy sẽ quay lại đồng cỏ sau 20 giây. | Ra đồng cỏ | Ẩn, khung lời dẫn rộng ra |

Nút "Rời đi" dùng được ở `petting` và `aiming`, bị khóa lúc bóng đang bay hoặc lắc, ẩn khi đã có kết quả.

**Kết quả dự kiến:** các bảng chiếm khoảng 24% canvas, chưa tính khung động tác. Trên cửa sổ như ảnh chụp của nhóm, canvas rộng thêm khoảng 18%.

## 3. Code dùng sẵn

Phần vị trí và CSS đã được dựng thử bằng trang HTML mẫu ở bốn cỡ cửa sổ: 1024×700, 1203×640, 1366×650 và 1920×950. Không có khối nào che nhau hay tràn chữ. Trang mẫu dùng font có bề ngang gần giống VT323 và chưa chạy trong game thật.

### Vị trí các khối

```ts
// src/config/encounterLayout.ts
// Bố cục màn Làm quen, tọa độ logic 960x540. Sửa vị trí chỉ ở file này.
export interface Rect { x: number; y: number; w: number; h: number }

export const ENCOUNTER_UI = {
  status: { x: 12, y: 12, w: 312, h: 142 },    // tên, tin tưởng, cơ hội bắt, bóng
  menu: { x: 676, y: 12, w: 272, h: 48 },      // âm thanh (3 trạng thái), rời đi
  portrait: { x: 12, y: 358, w: 166, h: 166 }, // biểu cảm, phóng 4 lần
  message: { x: 190, y: 420, w: 514, h: 104 }, // lời dẫn và nút chính
  gesture: { x: 716, y: 334, w: 232, h: 190 }, // webcam hoặc 6 nút động tác
} as const satisfies Record<string, Rect>;

/** Những vùng giao diện không được che. */
export const ENCOUNTER_STAGE = {
  pokemon: { x: 336, y: 64, w: 288, h: 276 },  // đủ chỗ cho Pokémon nhảy
  mound: { x: 312, y: 300, w: 348, h: 112 },   // ụ cỏ và bóng của nó
  handBall: { x: 634, y: 328, w: 76, h: 88 },  // bóng đang cầm
} as const satisfies Record<string, Rect>;

/** Chỗ Pokémon đứng (groundY) và chỗ cầm bóng. */
export const ENCOUNTER_SPOT = { x: 480, y: 340 };
export const ENCOUNTER_HAND = { x: 672, y: 370, groundY: 408 };

export function overlaps(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}
```

### Test vị trí

```ts
// src/config/encounterLayout.test.ts
import { describe, expect, it } from 'vitest';
import { ENCOUNTER_STAGE, ENCOUNTER_UI, overlaps, type Rect } from './encounterLayout';

const ui: [string, Rect][] = Object.entries(ENCOUNTER_UI);
const stage: [string, Rect][] = Object.entries(ENCOUNTER_STAGE);

describe('bố cục màn Làm quen', () => {
  it('mọi khối nằm trong canvas, chừa 6 px cho đáy khối', () => {
    for (const [name, r] of ui) {
      expect(r.x >= 0 && r.y >= 0 && r.x + r.w <= 960 && r.y + r.h <= 534, name).toBe(true);
    }
  });

  it('không khối nào che Pokémon, ụ cỏ, bóng hoặc khối khác', () => {
    for (const [name, r] of ui) {
      for (const [other, o] of [...stage, ...ui]) {
        if (other !== name) expect(overlaps(r, o), `${name} che ${other}`).toBe(false);
      }
    }
  });
});
```

### CSS

Thêm vào cuối `src/style.css`:

```css
/* ---------- Màn Làm quen ---------- */
.enc { position: absolute; left: var(--x); top: var(--y); width: var(--w); height: var(--h); }
.enc-status { display: flex; flex-direction: column; gap: 10px; padding: 8px 14px; }
.enc-status .top { display: flex; align-items: center; justify-content: space-between; }
.enc-status .name { font-size: 30px; color: var(--p-ui-border); white-space: nowrap; }
.enc-status .balls { display: flex; gap: 4px; }
.enc-status .trait { font-size: 20px; white-space: nowrap; }
.enc-status .bar .goal { position: absolute; top: -5px; width: 24px; height: 24px; margin-left: -12px; }
.enc-menu { display: flex; justify-content: flex-end; gap: 8px; }
.enc-portrait { padding: 0; overflow: hidden; }
.enc-portrait .portrait { border: 0; }
.enc-message { display: flex; align-items: center; gap: 14px; padding: 8px 14px; }
.enc-message .text { flex: 1; min-width: 0; font-size: 22px; line-height: 1.1; }
.enc-message .text b { display: block; font-weight: normal; font-size: 26px; color: var(--p-ui-border); margin-bottom: 4px; }
.enc-message .actions { display: flex; flex-direction: column; align-items: stretch; gap: 6px; }
/* Kết quả: khung động tác đã ẩn nên khung lời dẫn rộng ra, nút nằm ngang */
.enc-message.wide { width: 758px; }
.enc-message.wide .actions { flex-direction: row; gap: 10px; }

/* Khung động tác nằm trong canvas, phóng cùng tỉ lệ với canvas */
body.dock-panel #gesture-panel {
  left: calc(var(--gx) * var(--z)); /* --gx, --gy, --gw, --gh lấy từ ENCOUNTER_UI.gesture */
  top: calc(var(--gy) * var(--z));
  right: auto;
  bottom: auto;
  width: var(--gw);
  height: var(--gh);
  transform: scale(var(--z));
  transform-origin: 0 0;
}
body.dock-panel .gp-head, body.dock-panel .gp-bar { display: none; }
body.dock-panel #webcam-slot, body.dock-panel #gesture-panel.collapsed #webcam-slot { display: flex; height: 142px; }
body.dock-panel #webcam-slot > canvas, body.dock-panel #webcam-slot > video { object-fit: contain; }
body.dock-panel .kb-btn { font-size: 20px; padding: 4px 2px 2px; }

/* Làm mờ động tác không dùng ở bước hiện tại */
#gesture-panel[data-mode='pet'] .kb-btn[data-label='xoe_tay'],
#gesture-panel[data-mode='throw'] .kb-btn:not([data-label='cung_tay'], [data-label='xoe_tay']) { opacity: 0.35; }
#gesture-panel[data-mode='throw'] .kb-btn[data-label='cung_tay'],
#gesture-panel[data-mode='throw'] .kb-btn[data-label='xoe_tay'] { background: var(--p-ui-primary); }
```

## 4. Các bước vibe code

Có 7 bước, đánh số từ 0 đến 6. Kiểm tra xong mỗi bước thì commit.

### Bước 0: Giữ mốc

```text
git add -A
git commit -m "Moc truoc khi sua man bat Pokemon"
git switch -c sua-man-bat
```

Rồi dán:

```text
Đọc AGENTS.md, docs/FIX-ENCOUNTER.md và xem ảnh docs/encounter-mock.png. CHƯA sửa code game.
1. Chạy npm test và npm run build, báo kết quả.
2. So code hiện tại với mục 1 của FIX-ENCOUNTER. Chỗ nào đã khác thì báo lại.
3. Thêm vào AGENTS.md: "Giao diện màn Làm quen theo docs/FIX-ENCOUNTER.md. Vị trí các khối chỉ sửa trong src/config/encounterLayout.ts. Không viết tọa độ trực tiếp trong Encounter.ts."
```

**Kiểm tra:** test và build đang chạy tốt.

### Bước 1: Khung động tác vào trong canvas

```text
Đọc docs/FIX-ENCOUNTER.md mục 2 và 3. Chỉ làm khung động tác, chưa đổi các bảng khác.
- Chép nguyên văn src/config/encounterLayout.ts, file test và phần CSS vào cuối src/style.css.
- src/gesture/index.ts: đổi thành setGesturePanelVisible(visible, placement: 'side' | 'dock' = 'side'). Ghi placement vào panel.dataset.placement. Khi 'dock', đặt biến CSS --gx, --gy, --gw, --gh (đơn vị px) trên #gesture-panel từ ENCOUNTER_UI.gesture. Điều kiện thoát sớm phải so cả visible lẫn placement.
- src/ui/stage.ts: thêm mode 'dock'. Khi placement là 'dock': zoom = fit và không chừa chỗ cho khung, mode 'dock'. Riêng cửa sổ dọc còn dư từ BELOW_PANEL px phía dưới thì dùng 'below'. applyLayoutCss bật tắt class dock-panel trên body. Placement 'side' giữ nguyên cách tính cũ.
- Encounter.ts gọi setGesturePanelVisible(true, 'dock'). Home.ts và SpriteLab.ts giữ nguyên.
- Không sửa types.ts, engine.ts. Giữ nguyên id webcam-slot, gp-label, gp-conf.
```

**Kiểm tra:** từ Đồng cỏ vào Làm quen, canvas không đổi cỡ. Khung động tác nằm ở góc phải dưới trong canvas và to nhỏ theo cửa sổ. Ở nhà bấm "thu gọn" rồi vào Làm quen, sáu nút vẫn hiện. Màn Ở nhà không đổi. Lúc này bảng cũ vẫn còn, sẽ sửa ở bước sau.

### Bước 2: Dời sân khấu lên

```text
Đọc docs/FIX-ENCOUNTER.md. Đổi vị trí cảnh trong màn Làm quen.
- src/sprites/meadowArt.ts: ENCOUNTER_MOUND lấy x, y từ ENCOUNTER_SPOT. Giữ rx, ry, face.
- Encounter.ts: SPOT lấy từ ENCOUNTER_SPOT, HAND và HAND_GROUND lấy từ ENCOUNTER_HAND. Không còn số viết cứng cho ba giá trị này.
- Bóng bay từ góc phải dưới vào Pokémon: điểm giữa của đường cong là trung bình x của hai đầu, y = 60.
- Cây và bụi trong buildBackdrop(): cây ở (96, 290) và (850, 290), bụi ở (230, 300) và (730, 304). Giữ setScale(3) và depth theo y.
- Kiểm tra mọi chỗ khác dùng SPOT: rơi bóng, lắc, trượt, bỏ chạy.
```

**Kiểm tra:** Pokémon đứng giữa mặt ụ cỏ, bóng đổ nằm đúng dưới chân. Thử Hop của Pikachu và Stomp của Snorlax, không bị cắt đầu. Cây nằm giữa các vùng dành cho bảng, không bị che tán.

### Bước 3: Dựng lại các bảng

```text
Đọc docs/FIX-ENCOUNTER.md mục 2 và 3, xem docs/encounter-mock.png. Viết lại buildHud() trong Encounter.ts, không đổi máy trạng thái.
- Viết hàm nhỏ place(rect) trả về style gồm --x, --y, --w, --h. Lưu ý: h() trong src/ui/dom.ts gán style bằng Object.assign, cách này không đặt được biến CSS. Dùng el.style.setProperty() sau khi tạo phần tử.
- Khối status (class "enc panel enc-status"): hàng 1 là tên · độ khó và 3 icon bóng; hàng 2 là thanh tin tưởng rộng 228 px và số; hàng 3 là dòng "Cơ hội bắt" (docs/TI-LE-BAT.md); hàng 4 là tính cách. Bỏ số thứ tự Pokédex.
- scoreBar() trong src/ui/hud.ts: thêm tùy chọn dùng icon bóng làm mốc (class goal) thay cho vạch. Màn khác dùng scoreBar() không đổi. Thêm title "Từ 60 được lấy bóng" cho thanh, lấy số từ BALANCE.
- Khối menu (class "enc enc-menu"): nút âm thanh và nút "Rời đi".
- Khối portrait (class "enc panel enc-portrait"): chân dung phóng SCALE.portrait.
- Khối message (class "enc panel enc-message"): vùng chữ có role="status" và aria-live="polite", vùng nút.
- Xóa ba bảng cũ và các số left, top, right, bottom, width viết cứng của chúng.
```

**Kiểm tra:** so với ảnh mẫu, năm khối đúng chỗ. Thử cả 14 con, tên và tính cách không tràn bảng. Con dài nhất cần xem kỹ là Charmander, Meowth và Mimikyu.

### Bước 4: Lời dẫn và nút theo từng bước

```text
Đọc docs/FIX-ENCOUNTER.md, bảng "Từng bước hiện gì". Sửa Encounter.ts, giữ nguyên luật và điểm.
- Viết một hàm setMessage({ title, text, actions, wide }) và dùng cho mọi trạng thái. Không gán trực tiếp hint.textContent ở nơi khác.
- Dùng đúng chữ trong bảng. Số 60, 20 giây và 3/14 lấy từ BALANCE và dữ liệu thật, không viết cứng.
- Nút "Lấy bóng" bị khóa khi chưa đủ tin tưởng, sáng nhấp nháy khi đủ, phím B vẫn dùng được.
- Nút "Rời đi": dùng được ở petting và aiming; khóa ở throwing và shaking; ẩn ở caught và escaped.
- caught(): bỏ bảng giữa màn hình. Hiện kết quả trong khung message với wide = true, nút "Về nhà" và "Ra đồng cỏ".
- escape(): cũng dùng khung message với wide = true, giữ việc tự về đồng cỏ sau 3,5 giây.
- Gọi setGesturePanelCovered(true) ở caught và escaped. Khi rời màn phải gọi setGesturePanelCovered(false), để khung hiện lại ở lần gặp sau và ở nhà.
- Ném trượt: hiện lời "Trượt rồi!" 1,5 giây rồi chuyển sang lời dẫn của trạng thái tiếp theo. Trong lúc đó nếu trạng thái đổi thì không ghi đè lời mới.
- Màn chúc mừng đủ bộ vẫn giữ như cũ.
```

**Kiểm tra:** chơi đủ bốn kết cục: bắt được, trượt còn bóng, hết bóng, tin tưởng về 0. Ở mỗi bước chỉ có tối đa một nút vàng trong khung lời dẫn. Bắt được xong vào Ở nhà, khung động tác vẫn hiện.

### Bước 5: Khung động tác nói ngôn ngữ người chơi

```text
Đọc docs/FIX-ENCOUNTER.md. Sửa phần hiển thị của khung động tác, không đổi dữ liệu gửi vào engine.
- src/gesture/keyboardSource.ts: đổi dòng chú thích thành "Giữ phím hoặc giữ nút". Thêm data-label cho từng nút. title của nút dùng tên tiếng Việt, không dùng nhãn.
- Chuyển bảng tên tiếng Việt sang src/gesture/labels.ts, đủ 6 nhãn, khong_lam_gi là "Nghỉ". keyboardSource.ts và index.ts dùng chung bảng này.
- updatePanel() trong src/gesture/index.ts: gp-label hiện tên tiếng Việt. Không có động tác thì hiện "Nghỉ", không kèm phần trăm. Có động tác thì kèm phần trăm chỉ khi nguồn là webcam.
- index.html: đổi chữ "Nhãn" thành "Đang nhận".
- Thêm hàm setGesturePanelMode(mode: 'pet' | 'throw' | 'idle') ghi vào panel.dataset.mode. Encounter gọi 'pet' ở petting, 'throw' ở aiming, 'idle' ở throwing và shaking. Home gọi 'pet'. Khi rời màn đặt lại 'pet'.
- Thêm CSS cho data-mode='idle': mọi nút mờ như nút không dùng.
- Phòng thử ?lab=1 vẫn hiện nhãn gốc và phần trăm để người làm game kiểm tra model.
```

**Kiểm tra:** bấm "Lấy bóng", nút 4 và 5 sáng, nút 1–3 mờ. Giữ 4 rồi giữ 5 vẫn ném được. Không màn nào dành cho người chơi còn chữ `khong_lam_gi` hay "model".

### Bước 6: Rà soát

```text
Đọc docs/FIX-ENCOUNTER.md. Rà soát cuối, chỉ sửa lỗi tìm thấy.
- Tìm trong Encounter.ts mọi tọa độ giao diện còn viết cứng, chuyển về encounterLayout.ts.
- Chụp màn Làm quen ở petting, aiming, caught với cửa sổ 1024x700, 1366x650, 1920x950. Báo khối nào che nhau, chữ nào tràn hoặc nhỏ hơn 18 px.
- Thử cửa sổ dọc 800x1200: khung động tác nằm dưới canvas, không mất nút.
- Dùng phím Tab đi qua mọi nút, thấy rõ nút đang chọn. Nút bị khóa không bấm được bằng phím B hoặc Enter.
- Vào ra màn Làm quen 10 lần, số phần tử trong #ui không tăng dần.
- Thử tạm một canvas vuông 224x224 trong #webcam-slot: thấy trọn hình, không bị cắt trên dưới. Thử xong thì gỡ.
- Chạy npm test, npm run build. Cập nhật phần giao diện màn Làm quen trong SPEC.md và UPGRADE.md để không mâu thuẫn.
```

**Kiểm tra:** nhờ một người chưa chơi bao giờ thử bắt một con mà không hướng dẫn. Họ dừng lại ở đâu thì sửa lời dẫn ở đó. Đạt rồi mới nhập nhánh `sua-man-bat` vào `main`.

## 5. Lỗi hay gặp

| Lỗi | Nguyên nhân thường gặp | Câu nhắc AI |
| --- | --- | --- |
| Mọi bảng dồn vào góc trái trên | Biến CSS không được đặt | "Dùng style.setProperty('--x', ...), không dùng Object.assign" |
| Khung động tác lệch khi đổi cỡ cửa sổ | Dùng px thật thay vì nhân với `--z` | "Giữ đúng CSS của body.dock-panel trong FIX-ENCOUNTER" |
| Khung động tác biến mất ở lần gặp sau | Quên bỏ trạng thái che | "Gọi setGesturePanelCovered(false) khi scene shutdown" |
| Pokémon lơ lửng khỏi ụ cỏ | Chỉ đổi `SPOT`, quên đổi `ENCOUNTER_MOUND` | "Cả hai lấy từ ENCOUNTER_SPOT" |
| Bóng rơi sai chỗ | Còn số cũ trong `absorb()` hoặc `miss()` | "Tìm mọi chỗ dùng y = 400 và 488" |
| Màn Ở nhà bị vỡ bố cục | Đổi nhầm chế độ `side` | "Chỉ Encounter dùng 'dock', các màn khác giữ 'side'" |

## 6. Checklist cuối

- [ ] Không bảng nào che Pokémon, ụ cỏ và bóng
- [ ] Canvas không đổi cỡ khi đi từ Đồng cỏ sang Làm quen
- [ ] Nhìn ảnh chụp bất kỳ bước nào cũng biết cần làm gì tiếp
- [ ] Chân dung biểu cảm đổi theo từng động tác và nhìn rõ
- [ ] Bước ném làm nổi đúng hai động tác nắm và xòe
- [ ] Kết quả bắt được hoặc bỏ chạy hiện trong khung lời dẫn
- [ ] Không còn tên nhãn kỹ thuật trên màn hình người chơi
- [ ] Phím 1–5, B, Esc vẫn hoạt động
- [ ] Khung webcam còn nguyên chỗ để gắn Teachable Machine
