# Khảo sát trước khi nâng cấp (Bước 0 của UPGRADE)

Ngày khảo sát: 2026-12-08. Nhánh: `nang-cap`. Mốc: commit "Moc truoc khi nang cap".

## 1. Test và build hiện tại

| Lệnh | Kết quả |
| --- | --- |
| `npm test` | 2 file, 18/18 test đạt (GestureEngine 6, công thức luật chơi 12) |
| `npm run build` | Đạt. `tsc --noEmit` không lỗi; bundle JS 1,26 MB (gzip 341 KB), chủ yếu là Phaser |

Không có lỗi cũ cần sửa trước Bước 1.

## 2. Chỗ đang viết cứng

### Kích thước 480×270

| File | Dòng | Nội dung |
| --- | --- | --- |
| `src/ui/stage.ts` | 2–3 | `GAME_W = 480`, `GAME_H = 270` (mọi file khác lấy từ đây) |
| `src/ui/stage.ts` | 9–14 | `computeZoom()` phóng theo số nguyên điểm ảnh thật |
| `src/main.ts` | 27 | `scale: { mode: Phaser.Scale.NONE, zoom }` |
| `src/style.css` | 43–44, 68–69 | `#stage` và `#ui` dùng `480px`, `270px` |
| `src/scenes/Title.ts` | 30 | lớp phủ tối `rectangle(0, 0, 480, 270, 0x1a1c2c, 0.45)` |
| `src/scenes/Credits.ts` | 43 | lớp phủ tối `rectangle(0, 0, 480, 270, 0x1a1c2c, 0.6)` |
| `src/scenes/SpriteLab.ts` | 8, 31–32 | `CENTER = {125, 150}`, lưới nền tới `270` và `250` |
| `src/sprites/backdrops.ts` | 312–332 | khoảng đất giữa màn Làm quen tâm `(240, 166)` |

### Tọa độ trong màn chơi (theo khung 480×270)

| File | Dòng | Nội dung |
| --- | --- | --- |
| `src/sprites/backdrops.ts` | 51 | `MEADOW.pathY` (đường mòn quanh y = 152) |
| `src/sprites/backdrops.ts` | 54–64 | vị trí 10 cây, 4 bụi cỏ |
| `src/sprites/backdrops.ts` | 65 | `MEADOW.bounds` (12, 40, W−12, H−8) |
| `src/sprites/backdrops.ts` | 183–189 | `ROOM`: tường, thảm, giường, chậu cây, biên |
| `src/sprites/backdrops.ts` | 223, 236–250 | cửa sổ, tranh, kệ sách trong phòng |
| `src/scenes/Meadow.ts` | 78–107 | chỗ xuất hiện từng con (`404,178`, `186,214`, `300,196`, `160,118`→`292,118`, đường của Snorlax) |
| `src/scenes/Meadow.ts` | 146, 157, 243, 285 | vùng chắn Snorlax 24 px, chỗ dự phòng `240,220`, Jigglypuff nhích ±22/±12, Eevee ló ra 17 px |
| `src/scenes/Encounter.ts` | 19–20 | `SPOT = {240, 184}`, `HAND = {240, 252}` |
| `src/scenes/Encounter.ts` | 198, 236, 243, 363, 381 | đường bay bóng (`-50`, `y: 30`), bóng nảy `-14`, rơi `SPOT.y - 6`, bỏ chạy tới `x = 560`, pháo sao `240,135` |
| `src/scenes/Home.ts` | 99–100, 115–117 | đi lại bán kính 20–70, vùng cấm giường và chậu cây |
| `src/scenes/Title.ts` | 34–37 | 4 Pokémon trang trí ở `(96,236)`, `(384,232)`, `(420,250)`, `(60,254)` |
| Mọi scene | nhiều chỗ | khung HUD dùng `left/top/width` px theo 480×270 (ví dụ `Meadow.ts:459`, `Encounter.ts:296, 407, 419`, `Home.ts:221, 239`) |

### Cỡ phóng sprite

| File | Dòng | Nội dung |
| --- | --- | --- |
| `src/sprites/actor.ts` | 34, 42–43 | `scale = 1` mặc định; bóng phóng `scale * max(0.8, w/40)` |
| `src/sprites/actor.ts` | 48–55 | vị trí sprite là tâm khung, coi như điểm chân (chưa lệch 4 px như UPGRADE) |
| `src/sprites/actor.ts` | 145–150 | vùng bấm theo cỡ khung Idle, nhỏ nhất 20 px |
| `src/scenes/Encounter.ts` | 21 | `SCALE = 2` |
| `src/scenes/Encounter.ts` | 391 | chân dung phóng 2 |
| `src/scenes/Home.ts` | 235 | chân dung phóng 3; sprite trong phòng phóng 1 |
| `src/scenes/Credits.ts` | 49 | chân dung phóng 1 |
| `src/scenes/SpriteLab.ts` | 16, 148 | phóng 1×, 2×, 3× |

### Mã màu

| File | Số mã màu | Ghi chú |
| --- | --- | --- |
| `src/sprites/backdrops.ts` | 99 | toàn bộ nền đồng cỏ, phòng, màn làm quen, cây, bụi; bóng đen `#000` với alpha |
| `src/style.css` | 20 | bảng Sweetie 16 ở `:root`, nền tối `#0d0e18`, lớp nền hộp thoại `rgba(13,14,24,.6)` |
| `src/sprites/pixelArt.ts` | 12 | bảng màu icon (bóng, tim, sao...) |
| `src/scenes/SpriteLab.ts` | 3 | ô vuông nền `0x2a2f45`, `0x333a55`, dấu tâm `0xef7d57` |
| `src/scenes/Title.ts` | 2 | lớp phủ `0x1a1c2c`, bóng chữ tiêu đề |
| `src/scenes/Credits.ts` | 1 | lớp phủ `0x1a1c2c` |
| `src/scenes/Encounter.ts` | 1 | `setTintFill(0xffffff)` lúc Pokémon bị hút vào bóng (UPGRADE cấm tô màu sprite) |
| `src/main.ts` | 1 | `backgroundColor: '#1a1c2c'` |

Lớp phủ tối, bóng đen: `Title.ts:30`, `Credits.ts:43`, `style.css:191` (hộp thoại), `backdrops.ts` (bóng cây, bụi, thảm, giường dùng `#000`).

### Số 7 Pokémon

| File | Dòng | Nội dung |
| --- | --- | --- |
| `src/scenes/Encounter.ts` | 377–378 | chữ "đủ 7 Pokémon", 7 trái tim |
| `src/scenes/Meadow.ts` | 26, 460 | chú thích, chữ "cả 7 Pokémon" |
| `src/scenes/Title.ts` | 48, 61 | `params.debug ? 7`, chữ "Gặp 7 Pokémon" |
| `src/config/pokemon.ts` | 1, 6–7, 12 | chú thích; kiểu `PokemonId` và `MeadowBehavior` liệt kê 7 con |
| `src/state/params.ts` | 1 | chú thích |
| `scripts/fetch-assets.mjs` | 2 | chú thích |

Đếm và điều kiện thắng đã dùng `POKEMON.length` (`Meadow.ts:446, 456`, `Encounter.ts:298, 304`).

## 3. Code khác SPEC ở đâu

| Chủ đề | SPEC | Code hiện tại |
| --- | --- | --- |
| Engine | Phaser 3 | Phaser 3.90, Vite 8, TypeScript 7, vitest 5 |
| Scene | Boot, SpriteLab, Meadow, Encounter, Home, Credits | Thêm `Title` (màn mở đầu); `SpriteLab` chỉ mở bằng `?lab=1` |
| Thư mục | `src/config`, `gesture`, `scenes`, `ui`, `state/save.ts` | Thêm `src/logic/rules.ts` (công thức thuần, có test), `src/sprites/` (đọc sprite PMD, vẽ nền, hiệu ứng), `src/audio/sfx.ts`, `src/state/runtime.ts`, `src/state/params.ts`, `src/ui/stage.ts` |
| Nguồn động tác | `types.ts`, `engine.ts` chép nguyên văn | Giữ nguyên văn. `teachableSource.ts` chưa có (đúng SPEC: làm sau) |
| Save | "có số phiên bản" | Key `pokemon-vuot-ve:save`, `version: 1`, gồm `caught`, `friendship`, `muted`, `congratsShown`. Khác phiên bản thì bỏ save cũ (Bước 8 phải đổi thành chuyển đổi) |
| Sprite | lấy từ PMDCollab | `scripts/fetch-assets.mjs` đọc `pokemon.ts` bằng regex, luôn tải thêm Idle, Walk, Sleep, Hurt, Hop, Rotate |
| Vị trí sprite | chưa quy định | Tâm khung đặt tại điểm chân, chưa trừ 4 px như `spriteY()` |
| Âm thanh | không nói | Web Audio tự tạo, Phaser tắt audio |

## 4. Việc cần làm theo thứ tự UPGRADE

1. Bước 1: thay `stage.ts` bằng `config/view.ts`, chuyển `Actor` sang `groundY`, đổi cỡ phóng.
2. Bước 2: gom 135 mã màu ở trên vào `config/palette.ts`, bỏ lớp phủ tối và `setTintFill`.
3. Bước 3: mở rộng `PokemonId`, `MeadowBehavior`; cho `fetch-assets.mjs` đọc chung một nguồn dữ liệu.
4. Bước 4–6: viết lại phần nền trong `backdrops.ts` và chỗ đặt Pokémon trong ba màn.
5. Bước 8: save `version: 1` phải chuyển sang phiên bản mới, không xóa.
