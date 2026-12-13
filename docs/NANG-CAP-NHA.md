# Workflow nâng cấp: bỏ Xoa đầu, thêm Nghỉ, màn Ở nhà, quà trang trí, hỏi bật camera, Mimikyu

File này viết theo code trong repo `barryallen2134/pokemon-vuot-ve`, commit `55aac48`, cộng thêm 2 file patch đi kèm. Ảnh mẫu nằm trong `nang-cap-nha-mock.png`.

**Cách dùng:**

1. Lưu file này thành `docs/NANG-CAP-NHA.md` và ảnh mẫu thành `docs/nang-cap-nha-mock.png`.
2. Làm Bước 0 để áp 2 patch. Patch đã có sẵn code của Bước 1, 2 và 4, và phần dữ liệu của Bước 5–6. Toàn bộ đã chạy test và thử trong trình duyệt.
3. Với Bước 1, 2, 4: chỉ cần kiểm tra. Với Bước 3, 5, 6, 7: dán prompt cho AI.

## Mục lục

1. [Tóm tắt thay đổi](#1-tóm-tắt-thay-đổi)
2. [Động tác và bảng Pokémon mới](#2-động-tác-và-bảng-pokémon-mới)
3. [Hỏi trước khi bật camera](#3-hỏi-trước-khi-bật-camera)
4. [Màn Ở nhà mới](#4-màn-ở-nhà-mới)
5. [Quà trang trí](#5-quà-trang-trí)
6. [Ảnh đại diện Mimikyu](#6-ảnh-đại-diện-mimikyu)
7. [Các bước](#7-các-bước)
8. [Lỗi hay gặp](#8-lỗi-hay-gặp)
9. [Checklist cuối](#9-checklist-cuối)

## 1. Tóm tắt thay đổi

| Yêu cầu | Cách làm | Ở đâu |
| --- | --- | --- |
| Xóa lớp Xoa đầu | Còn 6 nhãn, khớp đúng 6 class của model "Vuốt Pokemon v3". Phím đổi thành 1–5 | Patch, Bước 1 |
| Thêm phần Nghỉ | `khong_lam_gi` hiện tên "Nghỉ". Lưới nút có ô Nghỉ, sáng lên khi không có động tác | Patch, Bước 1 |
| Hỏi bật camera | Game hỏi trước bằng hộp thoại của mình rồi trình duyệt mới hỏi. Nhớ lựa chọn, báo rõ khi bị chặn, tắt camera khi không cần | Patch, Bước 2 |
| Sửa màn Ở nhà | Canvas dùng hết chiều rộng. Thẻ thông tin và khung động tác chỉ hiện bên trái sau khi chọn một bạn | Prompt, Bước 3 |
| Avatar Mimikyu | Vẽ từ sprite đi lại kèm icon cảm xúc | Patch, Bước 4 |
| Quà khi đủ tim | 3 tim tặng một món đồ, 5 tim tặng khung ảnh | Dữ liệu trong patch, prompt Bước 5 |
| Trang trí nhà | Chế độ Trang trí, 10 ô cố định trong phòng | Dữ liệu trong patch, prompt Bước 6 |

## 2. Động tác và bảng Pokémon mới

### 6 nhãn

| Phím | Nhãn | Class trong model | Tên trên màn hình | Dáng tay |
| --- | --- | --- | --- | --- |
| 1 | `gai_cam` | Gãi cằm | Gãi cằm | Lòng bàn tay ngửa, ngón cong như móc |
| 2 | `choc_ma` | Chọc má | Chọc má | Chỉ giơ ngón trỏ, hướng ngang |
| 3 | `om_ma` | Ôm má | Ôm má | Hai tay khum như nâng khuôn mặt |
| 4 | `cung_tay` | Cụng tay/cầm bóng | Cụng tay | Nắm đấm hướng vào camera |
| 5 | `xoe_tay` | Thả bóng | Xòe tay | Lòng bàn tay hướng vào camera |
| Thả phím | `khong_lam_gi` | Nghỉ | Nghỉ | Hạ tay xuống hoặc để tay ra ngoài khung |

Bảng đổi tên class nằm trong `classMap` của `src/config/teachable.ts`. Sau này train lại mà đổi tên class thì sửa ở đó.

### Thích, ghét và biểu cảm

Còn 4 động tác vuốt ve, nên 6 con từng thích hoặc ghét Xoa đầu được đổi lại. Mỗi động tác có 3–4 con thích và 3–4 con ghét. Động tác thích luôn ra biểu cảm vui, động tác ghét ra biểu cảm giận hoặc lo.

| Pokémon | Thích | Ghét | `gai_cam` | `choc_ma` | `om_ma` | `cung_tay` |
| --- | --- | --- | --- | --- | --- | --- |
| Eevee | `om_ma` | `choc_ma` | Joyous + Laying | Angry + Rotate | Inspired + Hop | Worried + LookUp |
| Psyduck* | `choc_ma` | `om_ma` | Stunned + Idle | Happy + Pose | Dizzy + Rotate | Determined + Charge |
| Jigglypuff* | `choc_ma` | `gai_cam` | Angry + Withdraw | Joyous + Hop | Inspired + Rotate | Surprised + TumbleBack |
| Pikachu | `gai_cam` | `choc_ma` | Happy + Nod | Surprised + Shock | Teary-Eyed + Sit | Determined + Charge |
| Charmander | `cung_tay` | `gai_cam` | Angry + Rotate | Shouting + Attack | Teary-Eyed + Sit | Joyous + Hop |
| Snorlax* | `gai_cam` | `cung_tay` | Joyous + Sleep | Stunned + Idle | Sigh + Idle | Angry + Stomp |
| Gengar | `cung_tay` | `om_ma` | Happy + Nod | Determined + Swing | Worried + Sink | Joyous + Hop |
| Bulbasaur | `gai_cam` | `cung_tay` | Joyous + Hop | Surprised + Shake | Inspired + Sit | Worried + Cringe |
| Squirtle | `cung_tay` | `om_ma` | Inspired + LookUp | Angry + Rotate | Worried + Withdraw | Joyous + Pose |
| Togepi | `om_ma` | `cung_tay` | Inspired + Appeal | Surprised + Hop | Joyous + Dance | Crying + Hurt |
| Piplup* | `om_ma` | `choc_ma` | Happy + Nod | Angry + Attack | Joyous + Pose | Determined + Charge |
| Meowth* | `gai_cam` | `om_ma` | Joyous + Laying | Surprised + Hop | Angry + Swing | Determined + MultiStrike |
| Mimikyu* | `om_ma` | `choc_ma` | Stunned + Idle | Angry + Strike | Joyous + Hop | Determined + Charge |
| Mew | `choc_ma` | `gai_cam` | Angry + Cringe | Joyous + Twirl | Inspired + Float | Surprised + TumbleBack |

`*` là con có thay đổi. Mọi hình đều đã có trong `public/assets/pmd`, nên không cần chạy lại `npm run assets`.

## 3. Hỏi trước khi bật camera

Trước đây, vừa vào màn Ở nhà là trình duyệt đã hỏi quyền camera, người chơi chưa biết để làm gì. Camera cũng bật suốt, kể cả khi đang ở đồng cỏ. Giờ game làm như sau:

| Tình huống | Game làm gì |
| --- | --- |
| Lần đầu cần camera | Hiện hộp thoại "Chơi bằng tay qua camera?": giải thích hình chỉ xử lý trên máy, không lưu, không gửi đi. Nút "Bật camera" hoặc "Chơi bằng phím" |
| Đã chọn Bật camera, hoặc trình duyệt đã cho phép từ trước | Tự bật, không hỏi lại |
| Đã chọn Chơi bằng phím | Không hỏi nữa. Ô camera hiện "Bật camera" để bật lại |
| Trình duyệt đang chặn | Ô camera hiện "Camera bị chặn". Bấm vào thì hiện cách mở lại |
| Máy không có camera, hoặc app khác đang dùng | Báo đúng lý do, chuyển sang phím |
| Trang không chạy trên `https` | Ẩn ô camera, ghi "Cần https để bật camera" |
| Khung động tác ẩn (đồng cỏ, menu, đang mở Album, đã có kết quả bắt) | Tắt camera, đèn camera tắt. Hiện lại thì tự bật lại |

Phím 1–5 luôn dùng được, kể cả khi camera đang bật. Lựa chọn lưu trong `localStorage`, key `camera-choice`.

## 4. Màn Ở nhà mới

Xem ô 1 và 2 trong ảnh mẫu.

| Trạng thái | Hiện gì |
| --- | --- |
| Chưa chọn bạn nào | Thanh trên (tiêu đề ngắn, 5 nút), dòng gợi ý ở đáy. Không có khung động tác, canvas rộng hết cỡ |
| Đã chọn một bạn | Cột trái gồm thẻ (ảnh, tên, tim, quà) và khung động tác ngay bên dưới. Dòng gợi ý ẩn |
| Chế độ Trang trí | Xem mục 5 |

Vị trí các khung nằm trong `src/config/homeLayout.ts` (đã có trong patch, kèm test). Con được chọn phóng 6 lần ở giữa thảm. Khi nhảy, con cao nhất (Charmander) lên tới y = 128. Đã kiểm tra không khung nào che vùng này.

## 5. Quà trang trí

**Luật:**

- Mỗi con tặng **một món đồ khi đạt 3 tim** (60 thân thiết) và **một khung ảnh khi đạt 5 tim** (100 thân thiết). Tổng cộng 28 món.
- Quà mở một lần là giữ luôn, kể cả khi thân thiết giảm sau đó.
- Bản lưu cũ: các món đã đủ tim được mở luôn khi mở game (bản lưu lên v3).

**Món quà 3 tim:** đồ vật thường, chỉ gợi màu của con tặng, không vẽ hình nhân vật.

| Pokémon | Món quà | Pokémon | Món quà |
| --- | --- | --- | --- |
| Eevee | Gối tròn lông xù | Bulbasaur | Chậu cây lá to |
| Psyduck | Phao vịt vàng | Squirtle | Bể cá nhỏ |
| Jigglypuff | Micro hồng | Togepi | Đèn ngủ quả trứng |
| Pikachu | Đèn tia sét | Piplup | Quả cầu tuyết |
| Charmander | Lò sưởi mini | Meowth | Hũ đồng xu |
| Snorlax | Ghế lười khổng lồ | Mimikyu | Lều chăn nhỏ |
| Gengar | Đèn lồng tím | Mew | Chùm bóng bay hồng |

**Khung ảnh 5 tim:** khung gỗ, bên trong là hình đứng của con đó (lấy từ sprite, nét gọn như ảnh mẫu).

**10 ô đặt đồ:**

| Ô | Loại | Đặt được | Vị trí |
| --- | --- | --- | --- |
| `tuong-1`, `tuong-2` | Tường | Khung ảnh | Giữa chậu cây và cửa sổ |
| `ban-1`, `ban-2` | Mặt bàn | Khung ảnh | Trên cái bàn bên trái |
| `san-1` đến `san-6` | Sàn | Món quà 3 tim | Quanh phòng, tránh thảm và đồ đạc |

Tọa độ nằm trong `src/config/decor.ts`. Test đã kiểm tra: ô sàn không đè đồ đạc, thảm hay nhau; giữa các ô còn ít nhất 40 px để đi qua; giữa thảm luôn trống; ô tường không bị thanh trên hay cửa sổ che. Đồ trên sàn chặn đường đi như đồ đạc thật.

## 6. Ảnh đại diện Mimikyu

Chân dung PMDCollab của Mimikyu không sai: hai chấm đen trên tấm vải là mắt thật của nó. Nhưng khung 40×40 cắt mất cái đầu giả Pikachu, nên người chơi thấy một tấm vải không rõ là ai. Bản sửa vẽ ảnh đại diện từ sprite đi lại, phóng 2 lần, và thêm icon nhỏ ở góc theo cảm xúc (tim, giận, mồ hôi, ngôi sao). Biểu cảm trên sân vẫn là animation như cũ.

Pokémon khác gặp vấn đề tương tự thì thêm `avatar: 'sprite'` vào con đó trong `pokemon.ts`.

## 7. Các bước

### Bước 0: Giữ mốc và áp patch

Chép `webcam-va-phim.patch` và `nang-cap-nha-phan-1.patch` vào thư mục dự án. Nếu đã áp patch đầu từ lần trước thì bỏ dòng `git am` thứ nhất.

```text
git switch main
git pull
git switch -c nang-cap-nha
git am webcam-va-phim.patch
git am nang-cap-nha-phan-1.patch
npm test
npm run build
```

**Kiểm tra:** `git am` không báo lỗi, 66 test đều đạt, build không lỗi.

Tới Bước 3 thì vào màn Ở nhà vẫn hiện hộp thoại camera ngay. Đó là màn Ở nhà cũ, Bước 3 sẽ sửa.

Thêm vào `AGENTS.md`:

```text
Đọc docs/NANG-CAP-NHA.md trước khi sửa màn Ở nhà, quà trang trí và camera. Vị trí khung ở màn Ở nhà chỉ sửa trong src/config/homeLayout.ts, ô đặt đồ chỉ sửa trong src/config/decor.ts.
```

### Bước 1: Bỏ Xoa đầu, thêm Nghỉ (đã có trong patch)

**Kiểm tra:**

- Màn mở đầu, mục Hướng dẫn động tác có 5 phím và dòng Nghỉ.
- Ở màn Làm quen, giữ phím 1–5 thì khung "Đang nhận" ra đúng tên, thả ra thì ô Nghỉ sáng lên.
- Mở `?lab=1`, thử đủ 14 con × 4 động tác. Cặp nào nhìn không hợp thì sửa trong `pokemon.ts` và bảng ở mục 2.
- Bật camera trong `?lab=1`, phần xác suất có đúng 6 dòng.

### Bước 2: Hỏi trước khi bật camera (đã có trong patch)

**Kiểm tra trên máy thật:** mở DevTools, vào Application, Local Storage, xóa key `camera-choice` để thử lại từ đầu.

1. Vào màn Làm quen: hiện hộp thoại của game, trình duyệt chưa hỏi gì.
2. Bấm "Bật camera": trình duyệt hỏi quyền, chọn Cho phép, ảnh camera hiện trong ô nhỏ.
3. Rời ra đồng cỏ: đèn camera trên máy tắt. Vào lại màn Làm quen: camera tự bật, không hỏi.
4. Bấm ô camera để phóng to, bấm "Tắt camera". Tải lại trang: camera không tự bật, ô hiện "Bật camera".
5. Chặn camera trong cài đặt trang của trình duyệt, tải lại: ô hiện "Camera bị chặn", bấm vào thì có hướng dẫn mở lại.
6. Mở bằng `http://` với địa chỉ IP (không phải localhost): ô camera ẩn, game vẫn chơi bằng phím.

### Bước 3: Sửa màn Ở nhà

```text
Đọc docs/NANG-CAP-NHA.md mục 4 và xem docs/nang-cap-nha-mock.png (ô 1 và 2). Sửa src/scenes/Home.ts. Giữ nguyên Album, cách đi lại và cách tính thân thiết.
- Khi vào màn: vẫn gọi ensureGestureInput() để phím dùng được ngay, nhưng KHÔNG gọi setGesturePanelVisible(true).
- Khung động tác chỉ hiện khi đã chọn một bạn: trong select() gọi setGesturePanelMode('pet') rồi setGesturePanelVisible(true, 'dock', HOME_UI.gesture). Trong release() và khi rời màn gọi setGesturePanelVisible(false).
- Bỏ khung thông tin cũ (left 12, top 56, rộng 268). Làm thẻ mới ở HOME_UI.card theo ảnh mẫu: hàng trên có portrait(id, cảm xúc, 2) bên trái; bên phải là tên (26px), hàng tim, dòng "Thân thiết x/100". Bên dưới là dòng quà (để trống, Bước 5 điền) và nút "Thả ra chơi". Thẻ chỉ hiện khi đã chọn.
- Dòng gợi ý ở HOME_UI.hint: "Bấm vào một bạn để chọn và vuốt ve". Chỉ hiện khi chưa chọn ai và phòng có ít nhất 1 bạn.
- Tiêu đề rút gọn: "Nhà của bạn · {số trong phòng}/6 bạn", thêm "(debug)" nếu có ?debug=1. Số đã bắt (x/14) đã có trong tiêu đề Album.
- Thanh nút ở HOME_UI.menu, canh phải: Album, Trang trí (tạm khóa, Bước 6 dùng), Ra đồng cỏ, Menu, Âm.
- Đặt mọi khung bằng biến CSS --x --y --w --h như màn Làm quen. Hàm place() đang nằm trong buildHud() của Encounter.ts: chuyển sang src/ui/dom.ts với tên placeRect() để hai màn dùng chung (tránh trùng tên với place() của src/logic/decor.ts). Không viết tọa độ trực tiếp trong Home.ts.
- Khi đang chọn một bạn: các bạn khác không đi vào vùng x < HOME_UI.card.x + HOME_UI.card.w + 20 (thêm vào blocked()), để không chui dưới cột trái.
- Bấm vào chỗ trống trên sàn (không trúng bạn nào) thì thả bạn đang chọn. Esc cũng thả khi Album đang đóng.
- Mở Album thì setGesturePanelCovered(true), đóng thì false, như cũ.
```

**Kiểm tra:** so với ô 1 và 2 của ảnh mẫu. Lúc chưa chọn, canvas rộng hết cửa sổ, bên phải không còn khoảng trống. Chọn một bạn thì cột trái hiện, lần đầu có hộp thoại camera. Thả ra thì cột trái ẩn và đèn camera tắt. Thử ở 1366×650 và 1920×950.

### Bước 4: Ảnh đại diện Mimikyu (đã có trong patch)

**Kiểm tra:** Mimikyu trong Album, trên thẻ ở nhà và ở màn Làm quen đều thấy cái đầu giả. Vuốt ve thì icon ở góc đổi theo cảm xúc. Các con khác vẫn dùng chân dung như cũ.

### Bước 5: Nhận quà khi đủ tim

```text
Đọc docs/NANG-CAP-NHA.md mục 5 và xem ảnh mẫu ô 4. Dữ liệu và luật đã có: src/config/decor.ts, src/logic/decor.ts (newlyUnlocked, place, decorFootprints), bản lưu v3 trong src/state/saveData.ts (decor.unlocked, decor.placed).
- src/state/save.ts: thêm decorUnlocked(), isDecorUnlocked(id), unlockDecor(ids), decorPlaced(), placeDecor(slotId, itemId | null) (gọi place() của logic/decor.ts rồi lưu). reset() xóa cả quà. Viết test nếu save.ts đã có test.
- Home.onPet: nhớ thân thiết trước khi đổi, sau khi lưu gọi newlyUnlocked(id, cũ, mới). Có món mới thì unlockDecor, rồi đợi BALANCE.expressionMs (cho biểu cảm chạy xong) mới hiện hộp quà. Khi hộp đang mở thì onPet không làm gì. Nhiều món cùng lúc thì hiện lần lượt.
- Hộp quà như ảnh mẫu: "{tên} tặng bạn một món quà!", hình món đồ (Bước 6 vẽ, tạm dùng portrait của con đó), tên món, dòng "Quà khi đạt 3 tim" hoặc "Quà khi đạt 5 tim". Nút "Để sau" và "Đặt vào phòng" (Bước 6 nối vào chế độ Trang trí, tạm thời chỉ đóng hộp). Esc là Để sau. Kêu sfx.caught.
- Dòng quà trên thẻ: dưới 3 tim là "3 tim: {món quà}"; từ 3 tim là "Đã tặng: {món quà}" và dòng mờ "5 tim: Ảnh {tên}"; đủ 5 tim là "Đã tặng đủ 2 món".
- Album: mỗi ô thêm 2 chấm nhỏ dưới hàng tim, chấm sáng là quà đã nhận, title ghi tên món.
- Chỉ khi ?debug=1: thẻ có thêm nút nhỏ "+20" để tăng thân thiết khi thử.
```

**Kiểm tra:** với `?debug=1`, bấm "+20" tới 60 thì hộp quà hiện một lần. Vuốt động tác ghét cho tụt xuống 57 rồi lên lại 60 thì không hiện lại. Lên 100 thì hiện khung ảnh. Tải lại trang, quà vẫn còn.

### Bước 6: Vẽ đồ và chế độ Trang trí

```text
Đọc docs/NANG-CAP-NHA.md mục 5 và xem ảnh mẫu ô 3.
Vẽ đồ, file mới src/sprites/decorArt.ts:
- Vẽ 14 món quà bằng code, cùng cách với src/sprites/roomArt.ts: lưới ROOM_PIXEL = 4, màu chỉ lấy từ palette.ts, nắng từ trên bên trái, bóng đổ về phải dưới với alpha SHADOW_ALPHA. Mỗi món tối đa 14×16 điểm (56×64 px), chân sát đáy. Không vẽ hình Pokémon hay logo; chỉ gợi màu của con tặng. Texture key "decor:<id món>".
- Khung ảnh: khung gỗ 12×12 điểm (48 px) cho tường, 11×11 điểm (44 px) cho bàn, nền skyHorizon, bên trong vẽ idleFrame(id) từ src/ui/spriteAvatar.ts ở cỡ gốc, nằm giữa. Ảnh tải không đồng bộ: vẽ khung trống trước, có hình rồi mới cập nhật texture.
Đặt đồ trong Home:
- Vẽ mọi món trong save.decorPlaced() tại ô của nó, origin (0.5, 1) ở (slot.x, slot.y). Depth: ô sàn = slot.y; ô bàn = ROOM_LAYOUT.table.y1 + 1; ô tường = -50 (trên tường, dưới mọi thứ khác).
- blocked(): coi decorFootprints(save.decorPlaced()) như đồ đạc (onFurniture với lề 14). Con nào đang đứng trong chỗ vừa đặt thì escaping() hiện có giúp nó đi ra.
Chế độ Trang trí:
- Nút "Trang trí" (bỏ khóa) bật chế độ: thả bạn đang chọn, khung động tác ẩn, tiêu đề "Trang trí nhà · {số ô có đồ}/10 ô", thanh phải chỉ còn nút "Xong", gợi ý đáy "Bấm vào một ô để đặt hoặc cất đồ".
- Vẽ ô theo DECOR_SLOTS: ô trống viền đứt nét có dấu +, ô có đồ viền liền. Vùng bấm mỗi ô tối thiểu 40×40.
- Bấm một ô: mở bảng chọn giữa màn hình (hộp thoại, không đặt sát ô để khỏi tràn mép). Liệt kê món hợp loại ô. Món đã mở thì bấm được; món đang ở ô khác ghi "· đang ở ô khác" và chọn thì chuyển sang đây; món chưa mở thì mờ, ghi "{Pokémon} {số} tim". Thêm nút "Để trống" và "Đóng".
- Mỗi lần đặt hoặc cất: save.placeDecor, vẽ lại món, sfx.click. Esc đóng bảng chọn, Esc lần nữa thoát chế độ.
- Trong chế độ Trang trí, bấm vào Pokémon không chọn bạn đó.
- Nút "Đặt vào phòng" của hộp quà ở Bước 5: vào chế độ Trang trí và mở luôn bảng chọn của ô trống đầu tiên hợp với món đó. Hết ô trống thì chỉ vào chế độ.
- Chưa có món nào: bảng chọn ghi "Chưa có quà. Vuốt ve đến 3 tim để nhận quà đầu tiên."
```

**Kiểm tra:** đặt đủ 6 món sàn, để các bạn đi lại 2 phút: không ai đi xuyên đồ hay bị kẹt. Bạn đứng trước món đồ thì che món đồ, đứng sau thì bị che. Chọn một bạn: bạn đó vẫn ra được giữa thảm.

### Bước 7: Rà soát

```text
Đọc docs/NANG-CAP-NHA.md. Rà soát cuối, chỉ sửa lỗi tìm thấy.
- Tìm "Xoa đầu", "xoa_dau", "1–6", "1-6" trong src, docs, README.md, index.html. Sửa theo 6 nhãn mới. Cập nhật bảng Động tác và bảng Pokémon trong docs/SPEC.md và docs/UPGRADE.md theo mục 2 của file này.
- Chụp màn Ở nhà ở 1024x700, 1366x650 và 1920x950, trong 3 trạng thái: chưa chọn, đã chọn, Trang trí. Báo khung nào che con được chọn hoặc chữ nào tràn.
- Vào ra màn Ở nhà 10 lần, chọn rồi thả 10 lần: số phần tử trong #ui không tăng dần, đèn camera tắt mỗi lần thả.
- Mở bằng bản lưu v2 cũ: game không lỗi, quà đã đủ tim tự mở.
- Chạy npm test, npm run build, rồi thử bản build bằng npm run preview.
```

**Kiểm tra:** đạt hết thì gộp nhánh `nang-cap-nha` vào `main` để deploy.

## 8. Lỗi hay gặp

| Lỗi | Nguyên nhân thường gặp | Câu nhắc AI |
| --- | --- | --- |
| Hộp thoại camera hiện ngay khi vào nhà | Còn gọi setGesturePanelVisible(true) trong create() | "Chỉ hiện khung động tác trong select()" |
| Camera không tắt khi thả bạn | Quên gọi setGesturePanelVisible(false) trong release() | "Thả bạn thì ẩn khung, camera tự tắt theo khung" |
| Hộp thoại hỏi lại mỗi lần chọn | Tự gọi camera trong màn chơi | "Màn chơi không gọi camera, chỉ bật hoặc ẩn khung" |
| Các bạn chui dưới cột trái | Chưa thêm vùng cấm khi đang chọn | "Thêm vùng cột trái vào blocked() khi selected khác null" |
| Pokémon đi xuyên đồ trang trí | Chưa đưa decorFootprints vào blocked() | "Dùng decorFootprints(save.decorPlaced())" |
| Quà hiện lại nhiều lần | Tự tính mốc tim thay vì dùng newlyUnlocked | "Chỉ dùng newlyUnlocked(id, cũ, mới)" |
| Khung ảnh trống | Vẽ trước khi ảnh sprite tải xong | "Chờ idleFrame() xong rồi cập nhật texture" |
| Phím 5 không ném được | Còn dùng số phím cũ | "Phím 4 là nắm, phím 5 là xòe" |

## 9. Checklist cuối

- [ ] Không còn Xoa đầu ở đâu; phím 1–5 đúng tên; ô Nghỉ sáng khi thả tay
- [ ] Model "Vuốt Pokemon v3" nhận đủ 6 nhãn trong `?lab=1`
- [ ] Hộp thoại camera chỉ hiện khi cần, nói rõ hình không bị gửi đi
- [ ] Đèn camera tắt khi ở đồng cỏ, menu, hoặc khi chưa chọn bạn nào ở nhà
- [ ] Ở nhà: canvas rộng hết cỡ khi chưa chọn; cột trái chỉ hiện sau khi chọn
- [ ] Mimikyu nhận ra được trong Album, thẻ và màn Làm quen
- [ ] Đủ 3 tim và 5 tim thì nhận quà, đặt được vào phòng, tải lại không mất
- [ ] Bản lưu cũ mở được, 66 test trở lên đều đạt, build không lỗi
- [ ] Máy demo: đã chọn sẵn "Bật camera" trên đúng trình duyệt sẽ dùng
