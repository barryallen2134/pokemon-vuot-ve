# Workflow nâng cấp: 14 Pokémon, sprite to hơn, pixel 2.5D, tone sáng

Bản nâng cấp này dành cho game đã làm theo `docs/SPEC.md`. Làm xong, game có 14 Pokémon, sprite dễ nhìn hơn, đồng cỏ có chiều sâu và màu sắc tươi sáng.

**Cách dùng:** lưu file này thành `docs/UPGRADE.md`, cạnh `docs/SPEC.md`, rồi dán lần lượt các prompt ở mục 5.

**Khi hai file khác nhau, UPGRADE thắng.** Những gì UPGRADE không nhắc tới thì giữ như SPEC.

**Giao diện màn Làm quen** đã sửa lại theo `docs/FIX-ENCOUNTER.md` (Pokémon ở giữa, khung động tác nằm trong canvas). Ở phần đó, FIX-ENCOUNTER thắng file này.

## Mục lục

1. [Thay đổi gì](#1-thay-đổi-gì)
2. [7 Pokémon mới](#2-7-pokémon-mới)
3. [Cỡ sprite và khung nhìn](#3-cỡ-sprite-và-khung-nhìn)
4. [Phong cách hình ảnh](#4-phong-cách-hình-ảnh)
5. [Các bước vibe code](#5-các-bước-vibe-code)
6. [Lỗi hay gặp](#6-lỗi-hay-gặp)
7. [Checklist cuối](#7-checklist-cuối)

## 1. Thay đổi gì

| Phần | Trước (SPEC) | Sau (UPGRADE) |
| --- | --- | --- |
| Số Pokémon | 7 | 14 |
| Canvas | 480×270 | 960×540 |
| Cách phóng canvas | Theo số nguyên | Vừa khít màn hình, giữ tỉ lệ 16:9 |
| Sprite ngoài đồng cỏ | Chưa quy định cỡ phóng | Phóng 3, 4 hoặc 5 lần theo xa gần |
| Đồng cỏ | Một màn hình | Rộng gấp đôi, cuộn ngang |
| Chiều sâu | Phẳng | Nền nhiều lớp, bóng đổ, khối có mặt trên và mặt trước |
| Màu | Chưa quy định | Bảng màu ban ngày ở mục 4 |
| Phòng ở nhà | Hiện mọi con đã bắt | Tối đa 6 con trong phòng, đổi con qua album |

**Không đổi:** 7 nhãn động tác (sau này `docs/NANG-CAP-NHA.md` bỏ `xoa_dau`, còn 6 nhãn), `types.ts`, `engine.ts`, các con số cân bằng và chỗ cắm Teachable Machine. Model đã train hoặc sắp train vẫn dùng được, vì model nhận diện bàn tay chứ không nhận diện Pokémon.

**Vì sao 2.5D chứ không phải 3D thật:** sprite PMDCollab là hình 2D. Chuyển sang engine 3D phải viết lại các màn chơi, camera và phần bấm chọn. 2.5D dùng nền nhiều lớp, bóng và khối giả, nên vẫn giữ được code hiện tại.

## 2. 7 Pokémon mới

Cả 7 con đã được kiểm tra trên kho [SpriteCollab](https://github.com/PMDCollab/SpriteCollab): có đủ 16 chân dung cảm xúc và đủ các animation trong bảng bên dưới.

### Tính cách

| Pokémon | Số | Tính cách | Thích | Ghét | Ngoài đồng cỏ | Độ khó |
| --- | --- | --- | --- | --- | --- | --- |
| Bulbasaur | 0001 | Hiền, thích phơi nắng | `gai_cam` | `cung_tay` | Ngồi sưởi nắng, thỉnh thoảng đi chậm | Dễ |
| Squirtle | 0007 | Nghịch, thích thể hiện | `cung_tay` | `om_ma` | Đi quanh bờ ao | Dễ |
| Togepi | 0175 | Em bé, mau khóc | `om_ma` | `cung_tay` | Lạch bạch đi theo con gần nhất | Dễ |
| Piplup | 0393 | Kiêu hãnh | `om_ma` | `choc_ma` | Đi oai vệ, lâu lâu dừng tạo dáng | Vừa |
| Meowth | 0052 | Tinh ranh, mê đồ lấp lánh | `gai_cam` | `om_ma` | Chạy đến các điểm lấp lánh trên cỏ | Vừa |
| Mimikyu | 0778 | Cô đơn, muốn được ôm | `om_ma` | `choc_ma` | Đứng dưới bóng cây, lùi lại khi chuột đến gần | Vừa |
| Mew | 0151 | Ham chơi, bí ẩn | `choc_ma` | `gai_cam` | Bay lượn hình số 8 | Khó |

Tính cả 14 con, mỗi động tác vuốt ve có 3–4 con thích và 3–4 con ghét (bảng đủ 14 con ở mục 2 của `docs/NANG-CAP-NHA.md`). Người chơi không thể dùng một động tác cho tất cả.

### Biểu cảm

Mỗi ô gồm **chân dung + animation**, đúng tên file trên PMDCollab.

| Pokémon | `gai_cam` | `choc_ma` | `om_ma` | `cung_tay` |
| --- | --- | --- | --- | --- |
| Bulbasaur | Joyous + Hop | Surprised + Shake | Inspired + Sit | Worried + Cringe |
| Squirtle | Inspired + LookUp | Angry + Rotate | Worried + Withdraw | Joyous + Pose |
| Togepi | Inspired + Appeal | Surprised + Hop | Joyous + Dance | Crying + Hurt |
| Piplup | Happy + Nod | Angry + Attack | Joyous + Pose | Determined + Charge |
| Meowth | Joyous + Laying | Surprised + Hop | Angry + Swing | Determined + MultiStrike |
| Mimikyu | Stunned + Idle | Angry + Strike | Joyous + Hop | Determined + Charge |
| Mew | Angry + Cringe | Joyous + Twirl | Inspired + Float | Surprised + TumbleBack |

Khi không có động tác: Normal + Idle.

**Lưu ý khi đổi bảng:**

- Togepi và Mimikyu có ít animation. Chỉ chọn trong nhóm mọi con đều có: Idle, Walk, Sleep, Hurt, Attack, Charge, Swing, Double, Rotate, Hop. Togepi có thêm Appeal, Dance. Mimikyu có thêm Shoot, Strike.
- Thư mục chân dung của Togepi và Mimikyu có thêm file tên kết thúc bằng `^`, như `Happy^.png`. Đó là bản cho hướng ngược lại, bỏ qua.

### Điểm và tỉ lệ bắt

Dùng đúng công thức trong SPEC: thích +20, bình thường +5, ghét −20; tỉ lệ bắt theo bảng "Cơ hội bắt" trong SPEC (docs/TI-LE-BAT.md). Không con mới nào có điểm riêng như Snorlax.

## 3. Cỡ sprite và khung nhìn

Thân Pikachu trong sprite gốc chỉ cao khoảng 25 px. Bảng dưới tính theo con số đó.

| Nơi hiện | Cỡ phóng | Pikachu cao | So với chiều cao canvas |
| --- | --- | --- | --- |
| Đồng cỏ, phía xa | 3 | 75 px | 14% |
| Đồng cỏ, ở giữa | 4 | 100 px | 19% |
| Đồng cỏ, phía gần | 5 | 125 px | 23% |
| Trong phòng | 4 | 100 px | 19% |
| Làm quen, con đang chọn ở nhà | 6 | 150 px | 28% |
| Chân dung 40×40 | 4 | 160 px | 30% |

Để so sánh, sprite để nguyên cỡ trên canvas 480×270 chỉ cao khoảng 9%.

**Ba quy tắc:**

- Cỡ phóng sprite luôn là số nguyên. Phóng 3,5 lần sẽ làm pixel chỗ to chỗ nhỏ.
- Vùng bấm tối thiểu 96×96 px, đặt theo thân con vật, không theo khung ảnh. Khung ảnh có nhiều phần trong suốt.
- `y` của mỗi con là vị trí **chân chạm đất** (`groundY`). Mọi thứ về xa gần, bóng và thứ tự vẽ đều tính từ số này.

Chép nguyên file này vào dự án:

```ts
// src/config/view.ts
export const VIEW = { width: 960, height: 540 };
export const WORLD = { width: 1920, horizonY: 190, minGroundY: 235, maxGroundY: 500 };

// Cỡ phóng luôn là số nguyên để pixel không bị méo.
export const SCALE = { encounter: 6, homeRoom: 4, homeSelected: 6, portrait: 4 };
export const MIN_HIT_SIZE = 96;

const BAND_SCALES = [3, 4, 5]; // xa, giữa, gần
const BAND_EDGES = [300, 400]; // ranh giới theo groundY
const HYSTERESIS = 12;         // tránh nhảy cỡ liên tục khi đứng sát ranh giới

/** Con ở xa nhỏ hơn, con ở gần to hơn. Truyền cỡ hiện tại để chống nhấp nháy. */
export function depthScale(groundY: number, current?: number): number {
  let band = BAND_EDGES.filter((edge) => groundY >= edge).length;
  const now = current === undefined ? -1 : BAND_SCALES.indexOf(current);
  if (now >= 0 && band > now && groundY - BAND_EDGES[band - 1] < HYSTERESIS) band -= 1;
  else if (now >= 0 && band < now && BAND_EDGES[band] - groundY < HYSTERESIS) band += 1;
  return BAND_SCALES[band];
}

/** Trong sprite PMD, chân chạm đất ở dưới tâm khung 4 px. lift là độ cao khi bay. */
export function spriteY(groundY: number, scale: number, lift = 0): number {
  return Math.round(groundY - 4 * scale - lift);
}

/** Bóng nằm tại groundY, nhỏ và nhạt dần khi con vật bay cao. */
export function shadowFor(scale: number, lift = 0) {
  const k = Math.max(0.5, 1 - lift / 160);
  return { width: Math.round(14 * scale * k), height: Math.round(5 * scale * k), alpha: 0.28 * k };
}
```

## 4. Phong cách hình ảnh

Cảm giác cần đạt: **một buổi sáng mùa xuân trong hộp đồ chơi pixel**. Trời trong, cỏ non, khối bo tròn, bóng xanh nhạt thay vì đen.

### Bảng màu

Đặt trong `src/config/palette.ts`. Code vẽ nền và giao diện chỉ lấy màu từ file này.

| Nhóm | Vai trò | Mã màu |
| --- | --- | --- |
| Trời | Trên cao, sát chân trời | `#7FD3FF`, `#E3F7FF` |
| Trời | Mây, bóng mây | `#FFFFFF`, `#D5ECFA` |
| Xa | Núi, đồi | `#B5DDF0`, `#A6E3B0` |
| Cỏ | Sáng, chính, tối | `#B4EC82`, `#93DB6B`, `#6FC05A` |
| Đất | Mặt trước bậc đất, mép dưới | `#D9A066`, `#B87B4B` |
| Đường mòn | Mặt, viền | `#F7E0AE`, `#E3BF82` |
| Nước | Mặt, ánh sáng | `#6FD3F2`, `#C9F4FF` |
| Cây | Sáng, chính, tối, thân | `#8FE08A`, `#5CC46B`, `#3FA35A`, `#A8704A` |
| Hoa | Hồng, vàng, trắng | `#FF8FB1`, `#FFD84D`, `#FFFFFF` |
| Nhà | Tường, tường bên | `#FFF1D6`, `#F5DDB8` |
| Nhà | Sàn sáng, sàn tối | `#F2C68F`, `#E5B277` |
| Nhà | Thảm, họa tiết thảm | `#8EC9F5`, `#F9F3FF` |
| Bóng | Mọi loại bóng, trong suốt 28% | `#3D5A80` |
| Giao diện | Nền bảng, viền, chữ | `#FFFBEF`, `#5B4B8A`, `#33295A` |
| Giao diện | Nút chính, nút phụ | `#FFC94D`, `#FF9B7A` |
| Giao diện | Tim, thanh tin tưởng | `#FF5C8A` |
| Giao diện | Chữ độ khó Dễ, Vừa, Khó (`diffEasy`, `diffMedium`, `diffHard`): chỉ dùng cho chữ độ khó trên nền sáng | `#257A36`, `#9A5500`, `#B8283F` |

- Chữ luôn dùng `#33295A` trên nền bảng hoặc trên nút, vì cặp này dễ đọc. Ngoại lệ duy nhất là chữ độ khó (docs/MAU-DO-KHO.md), không đặt lên nút vàng. Không viết chữ màu `#FF5C8A` trên nền sáng.
- **Không phủ màu lên sprite Pokémon.** Giữ đúng màu người vẽ đã chọn.

### 7 kỹ thuật tạo cảm giác 3D

| Kỹ thuật | Cách làm |
| --- | --- |
| Nền nhiều lớp | Khi cuộn ngang, lớp xa trôi chậm, lớp gần trôi nhanh: trời 0, mây 0,1, núi 0,25, đồi 0,5, mặt đất 1, cỏ sát màn hình 1,2 |
| Xa nhỏ, gần to | Dùng `depthScale(groundY)` cho Pokémon, cây và bụi cỏ |
| Che nhau đúng thứ tự | `setDepth(groundY)` cho mọi vật đứng trên mặt đất |
| Bóng chạm đất | Bầu dục màu bóng tại `groundY`. Con bay thì sprite lên cao, bóng ở lại và nhỏ đi |
| Khối có hai mặt | Bậc đất, bàn, giường vẽ mặt trên sáng và mặt trước tối hơn, cao 12–32 px |
| Một hướng sáng | Nắng từ trên bên trái. Cạnh trái trên sáng, bóng đổ về phải dưới. Áp dụng cho mọi vật |
| Camera nhẹ | Vào màn Làm quen thì zoom 1,0 đến 1,05 trong 400 ms. Nền lệch tối đa 6 px theo chuột |

Các lớp của đồng cỏ từ xa đến gần:

```text
y = 0    ┌──────────────────────────────┐
         │ trời, mây                    │ lớp 0 và 0,1
         │ núi xa                       │ lớp 0,25
         │ đồi                          │ lớp 0,5
y = 190  ├──────── chân trời ───────────┤
y = 235  │ phía xa    (phóng 3 lần)     │ ┐
y = 300  │ ở giữa     (phóng 4 lần)     │ ├ lớp 1: mặt đất, Pokémon, cây
y = 400  │ phía gần   (phóng 5 lần)     │ │
y = 500  │                              │ ┘
         │ ngọn cỏ sát màn hình         │ lớp 1,2, chỉ trang trí
y = 540  └──────────────────────────────┘
```

Người dùng bật "giảm chuyển động" trong hệ điều hành (`prefers-reduced-motion`) thì tắt zoom camera và lệch nền theo chuột.

### Nút bấm kiểu khối

```css
.btn {
  font: 24px 'VT323', monospace;
  color: #33295a;
  background: #ffc94d;
  border: 3px solid #5b4b8a;
  border-radius: 8px;
  padding: 6px 16px;
  box-shadow: inset 0 3px 0 #ffe7a6, 0 6px 0 #5b4b8a;
  cursor: pointer;
}
.btn:active { transform: translateY(4px); box-shadow: inset 0 3px 0 #ffe7a6, 0 2px 0 #5b4b8a; }
.btn:focus-visible { outline: 3px solid #33295a; outline-offset: 8px; }
.btn:disabled { opacity: 0.5; cursor: not-allowed; }
```

## 5. Các bước vibe code

Có 9 bước, đánh số từ 0 đến 8. Mỗi bước một prompt, kiểm tra xong thì commit. Nếu một bước làm hỏng game, quay lại commit trước rồi chạy lại prompt, đừng bảo AI vá chồng lên.

### Bước 0: Giữ mốc và khảo sát

Tự chạy trước:

```text
git add -A
git commit -m "Moc truoc khi nang cap"
git switch -c nang-cap
```

Chụp ảnh ba màn Đồng cỏ, Làm quen, Ở nhà để so sánh sau này. Sau đó dán:

```text
Đọc docs/SPEC.md và docs/UPGRADE.md. CHƯA sửa code game.
1. Chạy test và build, báo kết quả hiện tại.
2. Liệt kê những chỗ trong code đang viết cứng: kích thước 480x270, tọa độ, cỡ phóng sprite, mã màu, số 7 Pokémon. Ghi tên file và số dòng.
3. Cho biết code khác SPEC ở điểm nào, ví dụ tên file, engine, cấu trúc save.
4. Thêm vào AGENTS.md: "Đọc cả SPEC.md và UPGRADE.md, khi khác nhau thì UPGRADE thắng. Giữ engine và cấu trúc hiện có, không viết lại từ đầu. Không sửa types.ts và engine.ts."
Ghi kết quả khảo sát vào docs/AUDIT.md.
```

**Kiểm tra:** test và build đang chạy tốt. Nếu có lỗi cũ, sửa xong rồi mới sang Bước 1.

### Bước 1: Canvas mới và sprite to hơn

```text
Đọc docs/UPGRADE.md mục 3 và docs/AUDIT.md. Chỉ đổi kích thước, chưa đổi màu và chưa thêm Pokémon.
- Chép nguyên văn src/config/view.ts từ UPGRADE.
- Đổi canvas sang 960x540, phóng vừa khít màn hình giữ tỉ lệ 16:9 (Phaser.Scale.FIT, CENTER_BOTH), vẫn bật pixelArt và image-rendering: pixelated.
- Nhân đôi mọi tọa độ, khoảng cách và tốc độ di chuyển đang viết theo 480x270. Lớp giao diện HTML phải khớp đúng vị trí canvas khi đổi cỡ cửa sổ.
- Đổi vị trí mọi Pokémon sang groundY (chân chạm đất). Đặt sprite bằng spriteY(), thứ tự vẽ theo groundY.
- Đồng cỏ dùng depthScale(groundY, cỡ hiện tại). Làm quen, Ở nhà và chân dung dùng SCALE.
- Vùng bấm tối thiểu MIN_HIT_SIZE, tâm nằm cao hơn tâm khung 8 * scale px. Hai con chồng nhau thì chọn con gần hơn.
- Viết test cho depthScale: 235 ra 3, 300 ra 4, 400 ra 5; đang cỡ 3 ở 305 vẫn là 3; đang cỡ 3 ở 312 thành 4; dao động quanh 300 trong khoảng 8 px không đổi cỡ.
```

**Kiểm tra:** Pokémon cũ to rõ, pixel sắc nét, không con nào bị cắt đầu khi nhảy (thử Hop của Pikachu và Stomp của Snorlax). Thu nhỏ cửa sổ, nút vẫn nằm đúng chỗ.

### Bước 2: Bảng màu sáng

```text
Đọc docs/UPGRADE.md mục 4, phần Bảng màu. Chỉ đổi màu, không đổi bố cục.
- Tạo src/config/palette.ts với đủ màu trong bảng, đặt tên theo vai trò (grassLight, grass, grassDark, shadow, uiText...).
- Thay mọi mã màu viết cứng trong code vẽ nền và CSS bằng palette. CSS dùng biến, tạo từ palette.ts lúc khởi động.
- Bỏ mọi lớp phủ tối, vignette, bóng đen. Bóng dùng màu shadow với alpha 0.28.
- Không dùng setTint hay bộ lọc màu trên sprite và chân dung Pokémon.
- Tìm trong src xem còn mã màu nào ngoài palette.ts và báo lại.
```

**Kiểm tra:** đặt ảnh chụp cũ cạnh màn mới, màn mới sáng hơn rõ. Chữ trên mọi nút vẫn dễ đọc. Pokémon giữ nguyên màu gốc.

### Bước 3: Thêm dữ liệu 7 Pokémon

```text
Đọc docs/UPGRADE.md mục 2. Thêm 7 Pokémon mới vào src/config/pokemon.ts, đúng số, tính cách, thích, ghét, độ khó và bảng biểu cảm. Không đổi 7 con cũ.
- scripts/fetch-assets.mjs phải lấy danh sách từ một nguồn chung với pokemon.ts, không chép tay hai nơi. Tải thêm animation dùng ngoài đồng cỏ: Sit cho Bulbasaur, Pose cho Piplup, Float cho Mew.
- Chạy npm run assets, cập nhật manifest.json và credits.json cho đủ 14 con.
- Thay mọi số 7 viết cứng (đếm, điều kiện thắng, chữ trên màn hình) bằng độ dài danh sách.
- Viết test: có đúng 14 con, không trùng số; mỗi con có đủ 5 biểu cảm với 5 chân dung khác nhau; thích khác ghét; mọi chân dung và animation được nhắc tới đều có file thật trong public/assets/pmd; mỗi động tác có ít nhất 2 con thích và 2 con ghét.
- Con mới chưa có cách di chuyển riêng thì tạm đi lang thang.
```

**Kiểm tra:** mở `?lab=1`, bấm đủ 7 con mới × 5 động tác. Cặp nào nhìn không hợp thì sửa trong `pokemon.ts` và trong bảng của file này. Màn Credits có đủ 14 con.

### Bước 4: Đồng cỏ rộng và tính cách ngoài đồng

```text
Đọc docs/UPGRADE.md mục 2 và 3. Mở rộng scene Meadow.
- Thế giới rộng WORLD.width, cuộn ngang bằng: kéo chuột hoặc ngón tay, phím mũi tên trái phải, hai nút mũi tên ở mép màn hình. Camera không ra ngoài biên.
- Kéo quá 8 px là cuộn, dưới 8 px là bấm chọn. Bấm chọn phải tính theo tọa độ thế giới.
- Pokémon chỉ đi trong khoảng minGroundY đến maxGroundY, tránh cây và ao. Chia đều 14 con trên toàn chiều rộng, cách nhau ít nhất 120 px lúc bắt đầu.
- Mỗi cách di chuyển là một hàm riêng trong src/behaviors/, dùng chung một interface:
  - Bulbasaur: Sit 4-7 giây, rồi Walk chậm đến chỗ nắng khác.
  - Squirtle: đi theo các điểm quanh bờ ao.
  - Togepi: đi theo con gần nhất, dừng khi còn cách 70 px.
  - Piplup: đi thẳng, mỗi 5 giây dừng và chạy Pose một lần.
  - Meowth: có 5 điểm lấp lánh, chạy đến từng điểm rồi nghỉ 1 giây.
  - Mimikyu: ở dưới tán cây, lùi tối đa 60 px khi chuột cách dưới 100 px, dừng lại sau 1 giây để vẫn bấm được.
  - Mew: bay hình số 8, lift dao động 30-60 px, dùng Float. Bóng ở mặt đất, nhỏ theo shadowFor().
- Mép màn hình hiện mũi tên nhỏ khi còn Pokémon chưa bắt ở phía đó.
- Nhớ vị trí camera khi quay lại từ màn Làm quen.
```

**Kiểm tra:** để chạy 3 phút, không con nào kẹt hay ra ngoài biên. Bấm được từng con trong 14 con, kể cả Mew và Mimikyu. Trên điện thoại, kéo để cuộn không bị tính là bấm.

### Bước 5: Đồng cỏ 2.5D

```text
Đọc docs/UPGRADE.md mục 4. Làm đồng cỏ có chiều sâu, giữ nguyên luật chơi và cách di chuyển.
- Vẽ các lớp nền theo sơ đồ và tốc độ cuộn trong UPGRADE: trời, mây trôi chậm, núi, đồi, mặt đất, cỏ sát màn hình. Lớp có tốc độ khác 1 phải đủ rộng để không hở mép khi cuộn hết cỡ.
- Mỗi lớp vẽ một lần vào texture lúc vào màn, không vẽ lại mỗi khung hình. Dùng seed cố định.
- Mặt đất: cỏ phía xa nhạt và nhỏ, phía gần đậm và to. Thêm 2-3 bậc đất có mặt trên màu cỏ và mặt trước màu đất, cao 16-24 px, đặt ở nơi Pokémon không đi qua.
- Cây: thân, tán gồm 3 khối tròn pixel chồng nhau với ba sắc độ, sáng ở trên bên trái. Cây, bụi, đá đều có bóng đổ về phải dưới và setDepth theo groundY.
- Ao: mép đất tạo cảm giác mặt nước thấp hơn cỏ, có vài vệt sáng nhấp nháy chậm.
- Mọi Pokémon có bóng theo shadowFor().
- Cỏ sát màn hình nằm trên cùng, không nhận chuột, không che quá 40 px dưới đáy.
- Vẽ chi tiết nền theo lưới 4 px để cỡ pixel gần với sprite.
```

**Kiểm tra:** cuộn ngang thấy núi trôi chậm hơn cỏ. Pokémon đi sau cây thì bị cây che, đi trước thì che cây. Mọi bóng đổ cùng một hướng.

### Bước 6: Làm quen và Ở nhà 2.5D

```text
Đọc docs/UPGRADE.md mục 4. Nâng cấp scene Encounter và Home, giữ nguyên máy trạng thái và cách tính điểm.
Encounter:
- Nền dùng cùng phong cách với Meadow. Pokémon đứng trên một ụ cỏ tròn có mặt trên và mặt trước, groundY khoảng 400 (sau FIX-ENCOUNTER: 340, lấy từ ENCOUNTER_SPOT).
- Vào màn: camera zoom 1.0 đến 1.05 trong 400 ms. Các lớp nền lệch tối đa 6 px theo chuột. Tắt cả hai khi prefers-reduced-motion.
- Bóng ném: to lúc gần người chơi, nhỏ dần khi bay tới Pokémon, có bóng đổ chạy dưới đất.
- Chân dung phóng 4 lần trong khung khối, không che Pokémon.
Home:
- Phòng nhìn từ trên chéo xuống: tường sau, một mảng tường bên, sàn gỗ. Giường, bàn, kệ, chậu cây là khối có mặt trên và mặt trước. Nắng từ cửa sổ tạo vệt sáng trên sàn.
- Trong phòng tối đa 6 con. Danh sách con đang ở trong phòng lưu cùng save.
- Nút Album mở bảng 14 ô: con đã bắt hiện chân dung, tên, tim và nút "Cho vào phòng"; con chưa bắt hiện dấu hỏi. Phòng đầy thì hỏi đổi với con nào.
- Con được chọn ra giữa thảm, phóng SCALE.homeSelected. Các con khác tránh thảm.
```

**Kiểm tra:** chạy đủ ba kết cục bắt được, trượt, bỏ chạy. Mở `?debug=1`, phòng có 6 con, đổi được con khác từ Album.

### Bước 7: Giao diện kiểu khối

```text
Đọc docs/UPGRADE.md mục 4, phần Nút bấm kiểu khối. Đồng bộ giao diện.
- Mọi nút dùng style .btn. Nút phụ đổi nền sang màu nút phụ của palette. Bảng thông tin có viền dày và đáy khối giống nút.
- Thanh tin tưởng là ống pixel có vệt sáng phía trên, có vạch ở mốc 60, hiện số bên cạnh. (Màn Làm quen: mốc là hình quả bóng, xem FIX-ENCOUNTER.)
- Màn mở đầu dùng nền đồng cỏ tự cuộn chậm, vài Pokémon đi qua, tên game có chữ nổi khối.
- Khung webcam-slot giữ nguyên id và chức năng, chỉ đổi viền.
- Chữ nhỏ nhất 18 px trên màn hình 1366x768. Mọi nút bấm được bằng phím Tab và Enter, thấy rõ nút đang chọn.
- Khung webcam và nút động tác không che Pokémon hay chân dung ở 1366x768 và 1920x1080. (Màn Làm quen: khung nằm trong canvas theo FIX-ENCOUNTER.)
```

**Kiểm tra:** xem ở hai cỡ 1366×768 và 1920×1080. Đứng cách màn hình 2 m vẫn đọc được tên và thanh tin tưởng.

### Bước 8: Save cũ, hiệu năng, deploy

```text
Đọc docs/UPGRADE.md. Rà soát cuối.
- Save cũ chỉ có 7 con phải mở được: giữ nguyên con đã bắt và điểm thân thiết, tự thêm danh sách con trong phòng (tối đa 6), tăng số phiên bản save. Viết test cho việc chuyển save. Người đã bắt đủ 7 con cũ thấy 7/14, không hiện màn chúc mừng.
- Màn tải có thanh tiến trình. Một file ảnh lỗi thì báo tên file, không treo game.
- Đo FPS ở Đồng cỏ với đủ 14 con và báo số. Dưới 55 FPS thì tìm nguyên nhân trước khi sửa, kiểm tra trước tiên xem có nền nào bị vẽ lại mỗi khung hình.
- Khi rời màn phải gỡ sự kiện, timer và tween. Vào ra Encounter 20 lần, số đối tượng không tăng dần.
- Chạy toàn bộ test và build. Cập nhật SPEC.md ở những chỗ UPGRADE đã thay đổi, để hai file không mâu thuẫn.
```

**Kiểm tra:** chơi thử với save cũ, chạy bản build bằng `npm run preview`. Đạt rồi mới nhập nhánh `nang-cap` vào `main` để deploy.

## 6. Lỗi hay gặp

| Lỗi | Nguyên nhân thường gặp | Câu nhắc AI |
| --- | --- | --- |
| Pixel chỗ to chỗ nhỏ | Cỡ phóng sprite lẻ | "Cỡ phóng sprite phải là số nguyên, lấy từ depthScale hoặc SCALE" |
| Pokémon lơ lửng trên bóng | Đặt sprite theo tâm khung | "Dùng spriteY(groundY, scale), bóng đặt tại groundY" |
| Con vật nhấp nháy to nhỏ | Không truyền cỡ hiện tại | "Gọi depthScale(groundY, currentScale)" |
| Bấm không trúng sau khi cuộn | Dùng tọa độ màn hình | "Dùng pointer.worldX và worldY" |
| Cuộn hết cỡ thấy mép trống | Lớp nền gần không đủ rộng | "Lớp có tốc độ s phải rộng ít nhất VIEW.width + (WORLD.width - VIEW.width) * s" |
| Màu sáng nhưng chói, rối | Quá nhiều chi tiết đậm ở nền | "Giảm số hoa và cỏ, nền nhạt hơn Pokémon" |
| Togepi hoặc Mimikyu đứng im khi vuốt | Chọn animation con đó không có | "Kiểm tra manifest, chỉ dùng animation có file" |
| AI viết lại cả game | Prompt quá rộng | "Dừng lại. Chỉ làm đúng bước này, giữ code hiện có" |

## 7. Checklist cuối

- [ ] 14 Pokémon đều xuất hiện, bấm được và bắt được
- [ ] 56 cặp biểu cảm (14 con × 4 động tác) đã xem trong `?lab=1`
- [ ] Pokémon nhìn rõ khi đứng cách màn hình 2 m
- [ ] Cuộn đồng cỏ thấy rõ các lớp xa gần, bóng đổ cùng hướng
- [ ] Không còn mảng tối hay bóng đen
- [ ] Save cũ mở được, hiện đúng số trên 14
- [ ] Phím 1–5 vẫn chơi được, khung webcam vẫn còn chỗ
- [ ] Nếu đã có model: 6 nhãn vẫn nhận đúng, không phải train lại
- [ ] Credits đủ tên người vẽ của 14 con, có giấy phép CC BY-NC 4.0

## Nguồn

- [SpriteCollab trên GitHub](https://github.com/PMDCollab/SpriteCollab): sprite, chân dung, giấy phép
- [sprites.pmdcollab.org](https://sprites.pmdcollab.org/): xem trước hình và tạo danh sách credits
- [Mô tả định dạng sprite PMD](https://wiki.pmdo.pmdcollab.org/PMD_Sprite_Format)
