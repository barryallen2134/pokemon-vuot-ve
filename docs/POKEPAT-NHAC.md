# Workflow: đổi tên web thành PokePat và thêm nhạc Littleroot Town

File này viết theo repo `barryallen2134/pokemon-vuot-ve`, commit `add06c2`. Lưu thành `docs/POKEPAT-NHAC.md`, chép file nhạc vào đúng chỗ ở mục 2, rồi làm theo mục 5.

## 1. Tên web đang nằm ở đâu

| Chỗ | File | Đổi thành |
| --- | --- | --- |
| Tên tab trình duyệt | `index.html`, dòng 7 `<title>` | `PokePat` |
| Logo màn chờ tải | `src/scenes/Boot.ts`, dòng 37 | `PokePat` |
| Logo màn Tiêu đề | `src/scenes/Title.ts`, dòng 76 | `PokePat`, thêm dòng phụ nhỏ "Làm quen & vuốt ve Pokémon" ngay dưới |
| Tiêu đề README | `README.md`, dòng 1 | `# PokePat` |

**Không đổi:**

- Khóa bản lưu `pokemon-vuot-ve:save` trong `src/state/save.ts`. Nếu đổi, người chơi mất hết Pokémon đã bắt.
- Tên `pokemon-vuot-ve` trong `package.json` và tên repo. Đổi tên repo sẽ đổi luôn đường link GitHub Pages. Nếu nhóm muốn link mới thì làm riêng sau, trên GitHub.

## 2. File nhạc

Chép file `Pokemon_-_Littleroot_Town.mid` vào `public/audio/littleroot-town.mid`. Tên mới không có dấu cách để đường dẫn khỏi lỗi.

Thông tin tôi đọc được từ file:

| Mục | Giá trị |
| --- | --- |
| Kiểu | MIDI type 1, 3 track, 1024 tick mỗi phách |
| Nhịp độ | 111 BPM, nhịp 4/4, giọng Đô trưởng |
| Độ dài | 49 ô nhịp, 105,97 giây (khoảng 1 phút 46 giây) |
| Track 0 | Chỉ có nhịp độ, không có nốt |
| Track 1 "Piano 1" | 525 nốt. Bè bass nằm từ nốt 36 đến 59, giai điệu từ 72 đến 93. Hai bè cách nhau rõ ràng |
| Track 2 "Piano 2" | 174 nốt, bè đệm từ 48 đến 77, mỗi lúc chỉ 1 nốt |
| Dung lượng | 6,5 KB |

Nhạc hết đúng ở ô 49 nên lặp lại từ đầu sẽ liền mạch.

## 3. Cách phát nhạc

Nhạc sẽ phát bằng Web Audio giống `src/audio/sfx.ts`, kiểu máy chơi game 8-bit, không cần thêm thư viện. File MIDI chỉ ghi nốt nào phát lúc nào, không chứa tiếng đàn, nên game tự tạo tiếng cho từng bè:

| Bè | Lấy từ | Tiếng | Âm lượng gốc |
| --- | --- | --- | --- |
| Giai điệu | Track 1, nốt từ 60 trở lên | Sóng vuông (`square`) | 0,022 |
| Bass | Track 1, nốt dưới 60 | Sóng tam giác (`triangle`) | 0,05 |
| Đệm | Track 2 | Sóng tam giác | 0,03 |

Âm lượng nhạc nhỏ hơn tiếng hiệu ứng (0,03 đến 0,08), để vẫn nghe rõ tiếng vuốt và tiếng ném bóng.

## 4. Lưu ý bản quyền

Littleroot Town là nhạc của Pokémon Ruby & Sapphire, thuộc Nintendo, Creatures, GAME FREAK. File MIDI này là bản chép lại của người khác. Khi đưa lên GitHub Pages, ai có link cũng nghe và tải được.

Nhóm tự quyết có công khai hay không. Workflow này làm 3 việc cho an toàn:

- Ghi nguồn trong màn Credits.
- Có công tắc `MUSIC.enabled` để tắt nhạc nhanh.
- Nếu thiếu file nhạc, game vẫn chạy bình thường, chỉ không có nhạc. Gỡ nhạc chỉ cần xóa file.

Dòng 405 trong `docs/SPEC.md` hiện ghi "Không dùng nhạc hay tiếng kêu từ game gốc", nên Bước 5 sửa lại dòng này cho đúng.

## 5. Các bước

### Bước 0: Giữ mốc

```text
git add -A
git commit -m "Moc truoc khi doi ten PokePat va them nhac"
git switch -c pokepat-nhac
```

### Bước 1: Đổi tên thành PokePat

```text
Đọc docs/POKEPAT-NHAC.md mục 1.
- Đổi tên ở 4 chỗ trong bảng mục 1 thành "PokePat".
- Ở màn Tiêu đề, thêm một dòng nhỏ "Làm quen & vuốt ve Pokémon" ngay dưới logo, cỡ khoảng một nửa logo, màu lấy từ palette.ts.
- Thêm <meta name="description" content="PokePat: làm quen và vuốt ve Pokémon bằng động tác tay. Đồ án học tập phi thương mại."> vào index.html.
- Không đổi khóa bản lưu, tên trong package.json, base trong vite.config.ts.
- Chạy npm run build.
```

**Kiểm tra:** tab trình duyệt hiện "PokePat"; màn chờ và màn Tiêu đề hiện logo PokePat; Pokémon đã bắt từ trước vẫn còn.

### Bước 2: Đọc file MIDI

```text
Đọc docs/POKEPAT-NHAC.md mục 2.
Tạo src/audio/midi.ts, không thêm thư viện:
- parseMidi(buf: ArrayBuffer): Song.
  Song = { duration: number (giây), notes: { time: number, dur: number, midi: number, vel: number (0..1), track: number }[] }.
  notes sắp theo time.
- Xử lý được: nhiều track, bảng nhịp độ (meta 0x51, có thể đổi giữa bài), running status, note-on vận tốc 0 = note-off, bỏ qua meta, sysex, control change, program change.
- duration lấy theo tick cuối cùng (End of Track) của bài, không lấy theo nốt cuối, để vòng lặp đủ 49 ô.
- Nốt nào có note-on mà không có note-off thì cho kết thúc ở cuối bài.
Tạo src/audio/midi.test.ts, đọc thẳng public/audio/littleroot-town.mid bằng fs:
- Có 699 nốt: 525 nốt ở track 1, 174 nốt ở track 2.
- duration nằm trong khoảng 105,9 đến 106,05 giây.
- Nốt thấp nhất là 36, cao nhất là 93.
- Nốt đầu tiên bắt đầu trước 0,01 giây.
Chạy npm test.
```

### Bước 3: Bộ phát nhạc

```text
Đọc docs/POKEPAT-NHAC.md mục 3.
1) Tạo src/config/audio.ts:
   export const MUSIC = {
     enabled: true,
     file: 'audio/littleroot-town.mid',
     volume: 1,            // nhân với âm lượng từng bè
     encounterVolume: 0.5, // ở màn Làm quen
     fadeSec: 0.4,
     voices: {
       melody: { wave: 'square', vol: 0.022 },
       bass: { wave: 'triangle', vol: 0.05 },
       pad: { wave: 'triangle', vol: 0.03 },
     },
     melodySplit: 60,      // track 1: từ nốt này trở lên là giai điệu
   } as const;
2) src/audio/sfx.ts: tách phần tạo AudioContext thành hàm export getAudioContext() để nhạc và hiệu ứng dùng chung một AudioContext. Hiệu ứng vẫn chạy như cũ. Sửa dòng chú thích đầu file cho đúng.
3) Tạo src/audio/music.ts:
   - Hàm thuần notesInWindow(song, from, to): trả các nốt bắt đầu trong khoảng [from, to) tính theo thời gian chạy liên tục, tự quay về đầu bài khi qua duration. Mỗi nốt trả kèm thời điểm thật (cộng số vòng × duration).
   - music.start(): lần đầu thì tải file bằng fetch(assetUrl(MUSIC.file)) và parseMidi. Lỗi hoặc thiếu file thì console.warn một lần rồi thôi, không ném lỗi.
   - Lên lịch trước: cứ 100 ms một lần, xếp các nốt trong 0,6 giây tới. Không xếp cả bài một lúc.
   - Mỗi nốt là một oscillator và một gain, có 3 giai đoạn: lên trong 5 ms, giữ 60% cho đến hết nốt, tắt dần trong 40 ms. Chọn bè theo bảng mục 3. Mọi nốt nối vào một musicGain chung, rồi mới ra loa.
   - music.stop(): mờ dần trong fadeSec rồi ngừng lên lịch.
   - music.setVolume(v): đổi âm lượng musicGain mượt trong 0,3 giây.
   - Không phát khi MUSIC.enabled = false.
4) Tạo src/audio/music.test.ts cho notesInWindow: khoảng giữa bài, khoảng vắt qua cuối bài (phải có nốt cuối của vòng 1 và nốt đầu của vòng 2), khoảng rỗng.
Chạy npm test.
```

### Bước 4: Nút âm thanh và lúc nào phát nhạc

```text
Đọc docs/POKEPAT-NHAC.md mục 5, Bước 4.
1) Bản lưu: thêm trường music: boolean vào SaveData, mặc định true. Trong sanitizeSave dùng d.music = r.music !== false. Không tăng SAVE_VERSION, để bản lưu cũ vẫn đọc được và có nhạc. Thêm save.music và save.setMusic(v).
2) muteButton() trong src/ui/hud.ts: đổi thành nút xoay vòng 3 trạng thái, giữ nguyên tên hàm để 4 màn không phải sửa:
   "Âm: bật" (nhạc + hiệu ứng) -> "Âm: tắt nhạc" (chỉ hiệu ứng) -> "Âm: tắt" (không có gì) -> quay lại.
   Đặt min-width để nút không đổi kích thước khi đổi chữ. Không để nút đè lên khối khác trong ENCOUNTER_UI.menu.
3) src/main.ts:
   - Trình duyệt chặn tự phát nhạc, nên phải đợi lần bấm chuột hoặc phím đầu tiên trên trang (pointerdown hoặc keydown, chỉ một lần) mới gọi music.start(), và chỉ khi save.music và !save.muted.
   - Khi tab bị ẩn (document.hidden) thì dừng nhạc, quay lại thì phát tiếp.
4) Màn Làm quen (Encounter): khi vào thì music.setVolume(MUSIC.encounterVolume), khi rời màn thì trả về MUSIC.volume.
5) Đổi trạng thái nút phải có tác dụng ngay, không cần tải lại trang.
Chạy npm test và npm run build.
```

**Kiểm tra:**

1. Mở trang mới: chưa có nhạc. Bấm "Bắt đầu" thì nhạc lên ngay.
2. Nghe hết khoảng 1 phút 46 giây: nhạc lặp lại từ đầu, không bị ngắt hay khựng.
3. Vào màn Làm quen: nhạc nhỏ lại, tiếng vuốt và tiếng ném bóng nghe rõ. Rời màn thì nhạc to lại.
4. Bấm nút âm 3 lần: lần lượt có nhạc và hiệu ứng, chỉ có hiệu ứng, im hẳn, rồi quay lại đầu. Tải lại trang, trạng thái vẫn giữ.
5. Chuyển sang tab khác 10 giây rồi quay lại: không có nốt nào dồn ra một lúc.
6. Xóa thử public/audio/littleroot-town.mid rồi chạy: game vẫn chơi được, Console chỉ có một dòng cảnh báo. Thử xong thì chép file lại.
7. Bật camera, vuốt liên tục 1 phút: nhạc không làm nhận diện động tác chậm đi.

### Bước 5: Credits và tài liệu

```text
- src/scenes/Credits.ts: thêm mục "Nhạc nền" ở cuối: "Littleroot Town, Pokémon Ruby & Sapphire. © Nintendo, Creatures, GAME FREAK. Bản MIDI chép lại: <nguồn tải file>. Phát lại bằng âm thanh 8-bit tự tạo."
- docs/SPEC.md dòng 405: đổi thành "Hiệu ứng 8-bit tạo bằng Web Audio. Nhạc nền Littleroot Town phát từ file MIDI qua Web Audio, ghi nguồn trong Credits, tắt được bằng MUSIC.enabled. Không dùng tiếng kêu từ game gốc."
- README.md: thêm một dòng ở phần ghi chú về nhạc nền và cách tắt.
- Chạy npm test, npm run build, rồi kiểm tra lại toàn bộ danh sách ở Bước 1 và Bước 4.
```

Ở mục Credits, nhóm điền trang web đã tải file MIDI vào chỗ `<nguồn tải file>`.
