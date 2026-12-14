# PokePat

Game web 2D pixel (đồ án học tập phi thương mại): gặp 14 Pokémon hoang dã trên đồng cỏ 2.5D cuộn ngang, làm quen bằng động tác tay, ném bóng thu phục, rồi mang về nhà vuốt ve. Luật chơi đầy đủ ở [docs/SPEC.md](docs/SPEC.md), phần nâng cấp ở [docs/UPGRADE.md](docs/UPGRADE.md), luật cho AI ở [AGENTS.md](AGENTS.md).

## Chạy thử

```bash
npm install
npm run dev        # mở http://localhost:5173
npm test           # 36 test: GestureEngine, công thức tin tưởng/tỉ lệ bắt/thân thiết, bảng Pokémon, cỡ phóng, chuyển save cũ
npm run build      # kiểm tra kiểu TypeScript và build ra dist/
npm run assets     # tải lại sprite từ PMDCollab (chỉ cần khi đổi bảng biểu cảm)
```

| Địa chỉ | Mở gì |
| --- | --- |
| `/` | Màn mở đầu |
| `/?debug=1` | Vào thẳng màn Ở nhà, có sẵn cả 14 con (6 con trong phòng, còn lại trong Album) |
| `/?lab=1` | Phòng thử sprite: 14 con × animation × 8 hướng × chân dung |

## Điều khiển khi chưa có model

| Phím | Động tác |
| --- | --- |
| 1 | Gãi cằm |
| 2 | Chọc má |
| 3 | Ôm má |
| 4 | Cụng tay / cầm bóng |
| 5 | Xòe tay / thả bóng |
| Thả phím | Nghỉ |
| B | Lấy bóng (khi tin tưởng từ 60) |
| Esc | Quay lại vuốt ve / đóng Album / thả bạn đang chọn ở nhà |
| ← → | Cuộn đồng cỏ (hoặc kéo chuột, hoặc nút hai bên mép) |

Giữ phím khoảng nửa giây thì mới tính. Ném bóng: giữ 4 rồi nhanh chóng chuyển sang giữ 5. Có thể giữ các nút trong khung "Động tác" thay cho phím.

## Cấu trúc

```text
docs/SPEC.md              luật chơi, bảng biểu cảm, con số cân bằng
public/assets/pmd/        sprite PMDCollab + manifest.json + credits.json (đã commit để demo không cần mạng)
public/model/             để trống; bỏ model Teachable Machine vào đây nếu muốn chạy offline
scripts/fetch-assets.mjs  tải sprite, đọc AnimData.xml, tra tên người vẽ
src/config/               pokemon.ts, balance.ts, teachable.ts, view.ts (canvas, cỡ phóng), palette.ts, meadowLayout.ts, roomLayout.ts
src/gesture/              types.ts, engine.ts (giữ nguyên theo SPEC), keyboardSource.ts, index.ts
src/logic/rules.ts        công thức thuần (có test)
src/behaviors/            cách di chuyển ngoài đồng cỏ của từng con
src/scenes/               Boot, Title, Meadow, Encounter, Home, Credits, SpriteLab
src/sprites/              đọc spritesheet PMD, nền và hình pixel vẽ bằng code, hiệu ứng
src/state/                save.ts + saveData.ts (localStorage phiên bản 3, tự chuyển save cũ), runtime.ts, params.ts
src/audio/sfx.ts          âm thanh 8-bit bằng Web Audio
src/ui/                   giao diện HTML đặt trên canvas
```

## Gắn Teachable Machine

Làm theo mục 6 của [docs/SPEC.md](docs/SPEC.md): tạo `src/gesture/teachableSource.ts`, sửa một dòng trong `src/gesture/index.ts`, dán link vào `src/config/teachable.ts`. Không phải sửa màn chơi nào. Nếu webcam hoặc model lỗi, game tự chuyển về bàn phím và hiện thông báo.

## Đưa lên mạng

`.github/workflows/deploy.yml` chạy test, build rồi deploy lên GitHub Pages mỗi khi push vào `main`. Lần đầu cần vào **Settings → Pages → Source** chọn **GitHub Actions**. Link Pages là `https`, đủ điều kiện để trình duyệt cho dùng webcam.

## Ghi nguồn

Sprite và chân dung Pokémon từ [PMDCollab SpriteCollab](https://sprites.pmdcollab.org/), giấy phép [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/). Tên người vẽ từng con có trong màn Credits. Pokémon thuộc Nintendo, Creatures, GAME FREAK.

Nhạc nền Littleroot Town (Pokémon Ruby & Sapphire) phát từ `public/audio/littleroot-town.mid` bằng âm thanh 8-bit tự tạo, nguồn ghi trong màn Credits (điền link tải file vào `MUSIC.sourceUrl`). Tắt nhạc cho mọi người: đặt `MUSIC.enabled = false` trong `src/config/audio.ts`, hoặc xóa file nhạc. Người chơi tự tắt bằng nút "Âm".
