# Tiến hóa

Phần đầu ghi những gì đã làm trong dự án này. Phía dưới là workflow gốc (EVOLUTION_WORKFLOW.md), giữ nguyên để đối chiếu.
Khi phần đầu và workflow khác nhau, làm theo phần đầu.

## Đã chốt

### Cấp và tim

- Game chưa có Level. **Cấp = giai đoạn tiến hóa**, tính theo tim:
  - Cấp 1: dạng gốc (con bắt được).
  - Cấp 2: mở ở **3 tim**.
  - Cấp 3: mở ở **5 tim**.
- Cấp tối đa = dạng cuối dòng. Ở cấp tối đa không tiến hóa nữa, dù đủ tim.
- Riêng Eevee: chỉ một lần tiến hóa, ở **5 tim**, chọn 1 trong 8 dạng. Eevee có cấp tối đa 2.
- Snorlax, Gengar, Mimikyu, Mew không có dòng tiến hóa: thẻ không hiện cấp, dòng tiến hóa ghi "Không có dạng tiến hóa".
- Tim không bị trừ khi tiến hóa. Không có cách tăng cấp nào khác ngoài tim, nên không đổi cân bằng gameplay.

| Loài gốc | Cấp 2 (3 tim) | Cấp 3 (5 tim) |
| --- | --- | --- |
| Charmander | Charmeleon | Charizard |
| Bulbasaur | Ivysaur | Venusaur |
| Squirtle | Wartortle | Blastoise |
| Togepi | Togetic | Togekiss |
| Piplup | Prinplup | Empoleon |
| Psyduck | Golduck | — |
| Jigglypuff | Wigglytuff | — |
| Pikachu | Raichu | — |
| Meowth | Persian | — |
| Eevee (5 tim) | Vaporeon, Jolteon, Flareon, Espeon, Umbreon, Leafeon, Glaceon, Sylveon | — |

Sửa dòng tiến hóa trong `src/config/evolution.ts` (`FORMS` và `EVOLUTION_RULES`), rồi chạy `npm run assets`.

### Dữ liệu

- `PokemonId` (loài gốc) vẫn là ID của con đó: tim, phòng, Album 14 ô, đếm số con đã bắt đều theo loài gốc. Tiến hóa không tạo bản sao.
- Dạng hiện tại lưu ở `forms` trong bản lưu (`loài gốc -> dạng`), chưa tiến hóa thì không có khóa. Không lưu thêm cờ nào khác, để không có hai nguồn sự thật.
- Bản lưu cũ không có `forms` thì đọc như chưa con nào tiến hóa. `sanitizeSave` bỏ dạng lạ hoặc dạng không thuộc dòng của loài. Chạy lại nhiều lần vẫn ra cùng kết quả. Không tăng `SAVE_VERSION` vì chỉ thêm trường có mặc định.
- Sprite dùng khóa chung `SpriteId` = loài gốc hoặc dạng tiến hóa. `Actor.id` là loài gốc (tính cách, biểu cảm), `Actor.look` là sprite đang vẽ.

### Luật (src/logic/evolution.ts)

- `canEvolve` từ chối với lý do `NO_RULE`, `NOT_ENOUGH_HEARTS`, `MAX_LEVEL`.
- `evolve(state, expectedForm, target)` kiểm tra lại tất cả, cộng thêm: `expectedForm` khác dạng hiện tại thì `ALREADY_EVOLVED` (chặn bấm hai lần), dạng không thuộc danh sách thì `INVALID_TARGET`.
- `save.evolve` đọc dữ liệu mới nhất rồi gọi `evolve`, hợp lệ mới ghi và lưu một lần. Gọi từ console cũng bị chặn như từ giao diện.

### Giao diện ở nhà

- Thẻ: tên dạng hiện tại, tim, "Cấp X/Y · điểm/100" (chỉ con có dòng tiến hóa), dòng tiến hóa: "Còn N tim nữa để tiến hóa", nút "Tiến hóa!", hoặc "Đã đạt cấp tối đa — không thể tiến hóa".
- Bấm "Tiến hóa!" mở hộp xác nhận. Con một dạng: hỏi lại. Eevee: lưới 8 ô (chân dung, tên, hệ), chọn một ô thì nút "Xác nhận tiến hóa" mới bấm được. "Hủy", Esc hoặc bấm ra ngoài thì đóng, không đổi gì.
- Thẻ cao thêm 26 px, khung động tác dời xuống tương ứng (`src/config/homeLayout.ts`).
- Album, danh sách đổi chỗ và các con trong phòng đều dùng dạng hiện tại.

### Hiệu ứng (src/sprites/evolutionFx.ts)

- Thứ tự: nền tối → vòng năng lượng và 3 vòng hạt sáng quay khác tốc độ, khác chiều, nhanh dần và co lại; Pokémon đổi hướng nhìn qua 8 hướng (xoay vòng) và phát sáng (glow WebGL) → chớp trắng → đổi sprite lúc trắng nhất, hạt sáng bung ra → dạng mới hiện dần, nền sáng lại. Tổng khoảng 3,3 giây.
- Bản lưu được ghi **trước** khi chạy hiệu ứng, sau khi đã chắc sprite dạng mới có. Tắt màn giữa chừng thì lần sau vẫn là dạng mới.
- Khi đang tiến hóa: khóa vuốt ve, chọn bạn khác, Album, Esc, chuyển màn và mọi nút giao diện; khung động tác bị che.
- Người chơi bật "giảm chuyển động" trong hệ điều hành: không quay hạt, không xoay hướng, không nhích cỡ, chớp nhẹ hơn.
- Âm thanh: `sfx.evolve()`, tạo bằng Web Audio, không dùng file ngoài. Theo nút Âm như mọi tiếng khác.
- Thiếu sprite dạng mới thì không tiến hóa, thẻ báo "Thiếu hình của ..." và console nhắc chạy `npm run assets`.

### Nút DEMO +1 TIM

- Có khi **mở `?debug=1`**, cả lúc `npm run dev` lẫn trên GitHub Pages (`DEMO = params.debug` trong `Home.ts`). Mở bình thường thì không có nút.
- Khác workflow (mục 6.3 muốn ẩn ở production): người làm đồ án cần bấm thử trên bản GitHub Pages khi trình bày, nên cho hiện theo `?debug=1`.
- `?debug=1` dùng bản lưu riêng `pokemon-vuot-ve:save:debug`, nên thử tiến hóa không làm bẩn bản lưu thật.
- Mỗi lần bấm cộng đúng một tim (`BALANCE.friendship.perHeart` điểm) qua cùng hàm với vuốt ve, vẫn chặn ở 100. 
- Vị trí: nút "+1 tim" (viền nét đứt) trên thẻ, cạnh "Thả ra chơi". Con nào được chọn cũng có, kể cả con không tiến hóa. (Bản đầu đặt ở góc dưới bên phải, dễ bị sót.)

### Sprite

- Lấy từ PMDCollab bằng `npm run assets` (`scripts/fetch-assets.mjs` đọc thêm `FORMS` trong `src/config/evolution.ts`). Ghi nguồn tự vào `credits.json`, màn Ghi nguồn hiện cả dạng tiến hóa.
- Dạng tiến hóa bắt buộc có `Idle`, `Walk` và chân dung `Normal`. Biểu cảm nào PMDCollab chưa có thì chỉ cảnh báo, game dùng `Idle` / `Normal` thay.
- Chân dung `Happy` của 14 loài gốc giờ luôn được tải vì màn Làm quen dùng khi bắt được.

### Chưa làm

- Chưa có hiệu ứng tiến hóa ở màn Làm quen / Đồng cỏ: tiến hóa chỉ ở nhà.
- Ngoài đồng cỏ, con chưa bắt luôn ở dạng gốc. Con đã bắt không ra đồng cỏ nữa nên không cần dạng tiến hóa ở đó.

---

# Workflow triển khai: Hệ thống tiến hóa Pokémon

> Tài liệu yêu cầu kỹ thuật và workflow để triển khai trong repository `barryallen2134/pokemon-vuot-ve`.
>
> **Phạm vi:** tiến hóa theo tim thân thiết, riêng Eevee được chọn 1 trong 8 dạng khi đạt 5 tim; có nút demo tăng tim; hiệu ứng Pokémon quay quanh vòng tròn và phát sáng khi tiến hóa; không tiến hóa khi đã đạt cấp tối đa.
>
> **Lưu ý trước khi code:** cần kiểm tra cấu trúc và quy ước thực tế của repository trước khi sửa. Không mặc định tên file, framework hoặc schema save trong tài liệu này là chính xác nếu chưa xác minh trong mã nguồn.

---

## 1. Mục tiêu và quy tắc nghiệp vụ

### 1.1 Quy tắc chung

- Số tim được tính từ hệ thống thân thiết hiện có; không tạo một bộ đếm tim thứ hai nếu dự án đã có dữ liệu tương đương.
- Mốc tiến hóa được cấu hình theo từng Pokémon: `3` hoặc `5` tim.
- Pokémon chỉ được tiến hóa khi đồng thời thỏa mãn:
  1. Có cấu hình tiến hóa hợp lệ.
  2. Đạt đủ số tim yêu cầu.
  3. Chưa ở cấp độ tối đa.
  4. Chưa tiến hóa khỏi nhánh/giai đoạn đó.
- Nếu Level tối đa, tuyệt đối không cho tiến hóa, kể cả khi đủ tim.
- Không có dạng tiến hóa thì không hiển thị nút tiến hóa.
- Không tự động tiến hóa. Người chơi chủ động xác nhận.
- Không làm mất số tim, Level, ID cá thể, vật phẩm hoặc dữ liệu chăm sóc hiện có khi tiến hóa.
- Một lần tiến hóa chỉ cập nhật cá thể hiện tại; không tạo bản sao Pokémon mới trong đội/Album.

### 1.2 Eevee: chọn 1 trong 8 dạng

Khi Eevee đạt **5 tim**, chưa đạt Level tối đa và đủ các điều kiện chung:

Hiển thị màn hình chọn một trong tám dạng:
1. Vaporeon
2. Jolteon
3. Flareon
4. Espeon
5. Umbreon
6. Leafeon
7. Glaceon
8. Sylveon

Yêu cầu:
- Hiển thị tên, hình/sprite và loại của từng dạng.
- Người chơi chỉ chọn **một** dạng.
- Có nút xác nhận và nút quay lại/hủy.
- Chỉ tiến hóa sau khi người chơi xác nhận.
- Chống double-click để không thể tiến hóa hai lần.
- Sau khi tiến hóa, cá thể không còn là Eevee và không thể chọn lại một nhánh khác.
- Các dạng Eeveelution trong phạm vi tính năng này không có tiến hóa tiếp theo.
- Không tự chọn ngẫu nhiên một dạng; lựa chọn thuộc về người chơi.

### 1.3 Cấp độ tối đa

- Xác định hằng số `MAX_LEVEL` từ cấu hình game nếu đã tồn tại; nếu chưa có Level thì phải thống nhất và bổ sung hệ thống Level trước khi bật tiến hóa.
- Điều kiện chặn: `level >= MAX_LEVEL`.
- Ở Level tối đa:
  - Không hiển thị nút tiến hóa hoặc hiển thị trạng thái bị khóa kèm lý do.
  - Không mở hộp chọn Eevee.
  - Logic nghiệp vụ phải từ chối tiến hóa kể cả khi gọi trực tiếp từ console/UI.
- Không tự ý thêm cơ chế tăng Level mới nếu yêu cầu hiện tại chỉ cần đọc Level sẵn có. Nếu game chưa có Level, ghi rõ đề xuất Level và xin xác nhận trước khi thay đổi cân bằng gameplay.

---

## 2. Thiết kế dữ liệu và cấu hình

### 2.1 Khảo sát trước khi triển khai

Tìm trong repository:
- Nơi khai báo danh sách Pokémon và ID loài.
- Nơi lưu cá thể Pokémon đang được chăm sóc.
- Nơi tính điểm thân thiết và quy đổi thành tim.
- Nơi lưu/load save và xử lý nâng cấp phiên bản save.
- Nơi render sprite Pokémon và giao diện thông tin.
- Nơi quản lý tween/animation, particle và âm thanh.
- Cách bật/tắt debug hoặc development mode.
- Các test hiện có và scripts trong `package.json`.

Dùng đúng cấu trúc, naming convention, hệ thống state và thư viện animation đang có. Tránh tạo một hệ thống save hoặc event bus song song.

### 2.2 Cấu hình tiến hóa

Tạo module cấu hình riêng ở vị trí phù hợp với kiến trúc hiện tại. Ví dụ schema khái niệm:

```ts
type EvolutionRule = {
  fromSpeciesId: string;
  toSpeciesId: string;
  requiredHearts: 3 | 5;
  method: "single" | "choice";
};

const EVOLUTION_RULES = {
  // Các Pokémon thông thường được cấu hình theo dữ liệu game.
  eevee: {
    requiredHearts: 5,
    method: "choice",
    targets: [
      "vaporeon",
      "jolteon",
      "flareon",
      "espeon",
      "umbreon",
      "leafeon",
      "glaceon",
      "sylveon"
    ]
  }
};
```

Đây là schema minh họa, cần điều chỉnh theo kiểu dữ liệu thật của dự án. Không chép nguyên nếu ID loài trong game khác.

### 2.3 Trạng thái cá thể

Ưu tiên dùng species ID hiện tại làm trạng thái loài chính và bổ sung metadata tiến hóa tối thiểu nếu cần, ví dụ:
- `evolvedFrom`: ID loài trước tiến hóa.
- `evolvedAt`: thời điểm tiến hóa (nếu dự án có chuẩn timestamp).
- `evolutionCount` hoặc cờ tương đương để chống lặp, chỉ thêm nếu có giá trị thực tế.

Không lưu đồng thời nhiều nguồn sự thật có thể mâu thuẫn (ví dụ `speciesId` mới nhưng `isEevee: true`).

### 2.4 Tương thích save cũ

- Viết migration có version nếu dự án đã dùng versioning.
- Save cũ không có metadata tiến hóa phải được đọc như Pokémon chưa tiến hóa, không crash.
- Không reset tim, Level, inventory hoặc lịch sử chăm sóc.
- Migration phải idempotent: chạy nhiều lần vẫn cho cùng kết quả.
- Có test load save cũ và save mới.

---

## 3. Logic nghiệp vụ

Tạo các hàm thuần hoặc service theo phong cách dự án:

```ts
canEvolve(pokemon, rule, maxLevel): {
  allowed: boolean;
  reason?: "NO_RULE" | "NOT_ENOUGH_HEARTS" | "MAX_LEVEL" | "ALREADY_EVOLVED";
}
```

```ts
getEvolutionOptions(pokemon): EvolutionOption[]
```

```ts
evolvePokemon(pokemon, targetSpeciesId): Pokemon
```

Điều kiện bắt buộc trong `evolvePokemon`:
1. Đọc dữ liệu cá thể mới nhất từ state.
2. Kiểm tra lại rule, tim, Level và trạng thái tiến hóa.
3. Với Eevee, xác nhận `targetSpeciesId` nằm trong đúng danh sách 8 dạng.
4. Từ chối target không hợp lệ.
5. Thực hiện cập nhật nguyên tử: thay species ID và metadata cần thiết, giữ nguyên ID cá thể và dữ liệu cần bảo toàn.
6. Phát event/thông báo thành công sau khi state đã cập nhật.
7. Lưu game theo cơ chế save hiện có.

Không chỉ dựa vào việc ẩn nút trên UI để bảo vệ điều kiện tiến hóa.

---

## 4. Giao diện và luồng người chơi

### 4.1 Khu vực thông tin Pokémon

Hiển thị:
- Tên Pokémon.
- Level hiện tại / Level tối đa (nếu game có Level).
- Số tim hiện tại.
- Tiến trình thân thiết.
- Nút **TIẾN HÓA** khi đủ điều kiện.

Trạng thái:
- Chưa đủ tim: ẩn nút hoặc hiển thị tiến trình còn thiếu.
- Đủ tim nhưng Level tối đa: khóa tiến hóa và ghi rõ “Đã đạt cấp tối đa — không thể tiến hóa”.
- Không có rule: không hiển thị nút.
- Đang tiến hóa: khóa các thao tác chăm sóc/chuyển Pokémon liên quan.
- Đã tiến hóa: hiển thị dạng hiện tại, không cho tiến hóa lại cùng nhánh.

### 4.2 Màn hình chọn dạng Eevee

Khi nhấn **TIẾN HÓA** với Eevee:
1. Mở modal/panel chọn dạng.
2. Hiển thị đủ 8 lựa chọn theo dạng lưới responsive.
3. Mỗi lựa chọn gồm sprite, tên và hệ.
4. Chọn một dạng sẽ làm nổi bật lựa chọn.
5. Nút “Xác nhận tiến hóa” chỉ bật khi đã chọn một dạng.
6. Nút “Hủy” đóng panel, không thay đổi dữ liệu.
7. Sau xác nhận, chuyển sang animation tiến hóa.

Không cho người chơi đổi target khi animation đã bắt đầu.

---

## 5. Animation tiến hóa: quay vòng tròn và phát sáng

### 5.1 Storyboard đề xuất

Tổng thời lượng mục tiêu: khoảng 3–4 giây; có thể tinh chỉnh theo nhịp game.

**Giai đoạn A — Chuẩn bị (0–0.4 giây)**
- Làm tối nhẹ nền hoặc phủ lớp overlay.
- Đưa Pokémon vào trung tâm vùng hiển thị.
- Hiện chữ “Đang tiến hóa…”.
- Khóa nút và input có thể gây thay đổi Pokémon.

**Giai đoạn B — Vòng năng lượng (0.4–1.8 giây)**
- Tạo vòng tròn ánh sáng quanh Pokémon.
- Các hạt sáng chạy theo quỹ đạo tròn.
- Pokémon quay quanh tâm hoặc sprite xoay nhẹ theo vòng tròn; ưu tiên chuyển động mượt, không làm sprite méo.
- Tăng dần độ sáng/glow và scale nhẹ.
- Có thể dùng 2–3 vòng hạt với tốc độ/chiều quay khác nhau để tạo chiều sâu.

**Giai đoạn C — Bùng sáng và chuyển dạng (1.8–2.5 giây)**
- Tăng cường độ ánh sáng nhanh.
- Flash trắng ngắn, không kéo dài gây khó chịu.
- Ẩn sprite cũ trong thời điểm flash.
- Thay texture/sprite bằng dạng mới đã chọn.
- Giữ nguyên vị trí và anchor để tránh sprite mới nhảy vị trí.

**Giai đoạn D — Xuất hiện dạng mới (2.5–3.5 giây)**
- Giảm glow từ từ.
- Hạt sáng tan/biến mất.
- Pokémon mới xuất hiện bằng scale/fade nhẹ.
- Hiện thông báo: “Eevee đã tiến hóa thành [Tên Pokémon]!”
- Mở lại input sau khi animation hoàn tất.

### 5.2 Yêu cầu kỹ thuật animation

- Dùng tween/timeline và particle system sẵn có của engine.
- Không tạo vòng lặp update thủ công nếu tween đáp ứng được.
- Dọn timer, tween, particle và listener khi scene bị shutdown.
- Có fallback nếu asset hiệu ứng hoặc âm thanh không tải được.
- Tôn trọng reduced-motion nếu ứng dụng có thiết lập hỗ trợ.
- Không để animation chạy hai lần do double-click hoặc event trùng.
- Nếu scene bị đóng giữa animation, state phải nhất quán: hoặc chưa tiến hóa, hoặc đã tiến hóa hoàn tất; không được lưu trạng thái nửa chừng.
- Nếu thiếu sprite dạng mới, không được giả vờ tiến hóa thành công. Hiển thị lỗi asset rõ ràng và giữ nguyên Pokémon.

### 5.3 Âm thanh

- Dùng hiệu ứng âm thanh tiến hóa nếu repository đã có asset phù hợp.
- Nếu chưa có, để cấu hình âm thanh optional; không chặn tiến hóa vì thiếu âm thanh.
- Không tải âm thanh không rõ giấy phép.

---

## 6. Nút DEMO tăng tim

### 6.1 Mục đích

Nút demo chỉ phục vụ kiểm thử nhanh, giúp QA thử điều kiện 3 tim / 5 tim mà không cần vuốt ve nhiều lần.

### 6.2 Hành vi

- Nhãn đề xuất: **DEMO +1 TIM**.
- Mỗi lần nhấn tăng đúng 1 tim hoặc lượng điểm thân thiết tương ứng với 1 tim theo công thức hiện tại.
- Phải gọi cùng hàm cập nhật thân thiết mà gameplay thật đang sử dụng.
- Không tự đặt trực tiếp số tim nếu hệ thống lưu điểm thân thiết gốc.
- Không vượt quá giới hạn thân thiết hiện có.
- UI tim và tiến trình phải cập nhật ngay.
- Có thể thêm nút **DEMO +5 TIM** nếu hữu ích, nhưng mặc định chỉ cần +1 tim để kiểm thử từng mốc.

### 6.3 Bảo vệ nút demo

- Chỉ hiển thị trong development/debug mode.
- Không hiển thị trong production build.
- Không cho nút demo thay đổi save thật của người chơi production.
- Nếu dự án có debug panel, đặt nút vào panel đó thay vì chen vào giao diện chính.
- Có thể dùng test save riêng hoặc reset test state.

---

## 7. Workflow triển khai chi tiết

### Phase 0 — Khảo sát và lập bản đồ code

1. Đọc README, hướng dẫn đóng góp và tài liệu kiến trúc.
2. Kiểm tra package scripts, framework và engine thực tế.
3. Tìm model Pokémon và species ID.
4. Tìm hàm tính điểm thân thiết / số tim.
5. Tìm Level và hằng số Level tối đa.
6. Tìm luồng save/load và migration.
7. Tìm nơi render Pokémon và cập nhật sprite.
8. Tìm cách tạo UI button/modal.
9. Tìm hệ thống tween, particle, audio.
10. Ghi lại các file dự kiến sửa và các rủi ro trước khi code.

**Điều kiện hoàn tất:** có sơ đồ luồng dữ liệu từ thao tác vuốt ve → thân thiết → tim → UI → save; xác định chính xác nguồn sự thật của Level và species.

### Phase 1 — Thiết kế dữ liệu

1. Chốt schema rule tiến hóa.
2. Thêm cấu hình Eevee với đúng 8 target.
3. Kiểm tra ID của cả 8 dạng trong Pokédex/data game.
4. Xác định mốc tim cho các Pokémon khác (3 hoặc 5) theo yêu cầu sản phẩm.
5. Chốt cách biểu diễn Level tối đa dựa trên code hiện có.
6. Chốt metadata tiến hóa tối thiểu.
7. Viết migration save cũ nếu schema thay đổi.

**Điều kiện hoàn tất:** dữ liệu cấu hình hợp lệ, không có ID loài bị thiếu, save cũ vẫn đọc được.

### Phase 2 — Logic tiến hóa

1. Viết hàm kiểm tra đủ điều kiện.
2. Viết hàm lấy danh sách dạng tiến hóa.
3. Viết hàm tiến hóa có kiểm tra lại ở tầng nghiệp vụ.
4. Chặn Level tối đa.
5. Chặn tiến hóa lặp.
6. Chặn target không thuộc danh sách cho phép.
7. Bảo toàn ID cá thể, tim, Level và dữ liệu khác.
8. Lưu state và gọi save đúng thời điểm.

**Điều kiện hoàn tất:** unit test logic chạy qua; UI chưa cần được tích hợp.

### Phase 3 — UI và chọn dạng Eevee

1. Thêm trạng thái tim/Level vào khu vực thông tin Pokémon nếu chưa có.
2. Hiển thị nút tiến hóa theo điều kiện.
3. Thêm modal chọn 8 Eeveelution.
4. Hiển thị sprite, tên và hệ.
5. Xử lý chọn một dạng, xác nhận, hủy.
6. Khóa nút trong lúc xử lý.
7. Hiển thị lý do khi không thể tiến hóa.

**Điều kiện hoàn tất:** người chơi chọn được một dạng; hủy không làm thay đổi save; Level tối đa không thể mở luồng tiến hóa.

### Phase 4 — Animation và âm thanh

1. Tạo overlay tiến hóa.
2. Đặt Pokémon ở tâm vùng animation.
3. Tạo vòng năng lượng.
4. Cho hạt sáng quay theo quỹ đạo tròn.
5. Thêm chuyển động xoay nhẹ cho Pokémon.
6. Tăng glow/brightness theo timeline.
7. Thực hiện flash và thay sprite tại đúng thời điểm.
8. Cho dạng mới xuất hiện và giảm glow.
9. Hiện thông báo thành công.
10. Dọn tween, particle, listener khi kết thúc hoặc scene đóng.
11. Thêm fallback nếu thiếu asset hoặc audio.

**Điều kiện hoàn tất:** animation chỉ chạy một lần, không lỗi scene, không làm sai state.

### Phase 5 — Nút demo

1. Xác định debug/development flag.
2. Thêm nút DEMO +1 TIM vào debug panel.
3. Gọi đúng hàm tăng thân thiết dùng trong gameplay.
4. Cập nhật UI tim ngay sau thao tác.
5. Ẩn hoàn toàn nút ở production.
6. Đảm bảo demo không làm bẩn save người chơi.

**Điều kiện hoàn tất:** test được mốc 3 tim và 5 tim nhanh chóng; production không có nút demo.

### Phase 6 — Kiểm thử

**Logic**
- 2 tim: không được tiến hóa ở mốc 3.
- 3 tim: được tiến hóa nếu rule yêu cầu 3 và Level chưa max.
- 4 tim: được tiến hóa nếu rule yêu cầu 3; chưa được nếu rule yêu cầu 5.
- 5 tim: được tiến hóa nếu rule yêu cầu 5 và Level chưa max.
- Level tối đa: luôn bị chặn.
- Không có rule: bị chặn.
- Đã tiến hóa: không lặp lại.
- Eevee: chỉ có đúng 8 lựa chọn.
- Eevee: chọn một dạng và không thể đổi sang dạng khác sau khi xác nhận.

**UI**
- Nút tiến hóa hiện/ẩn đúng.
- Modal có đủ 8 dạng.
- Hủy modal không đổi dữ liệu.
- Double-click không kích hoạt hai lần.
- Nút demo chỉ có trong development.
- Tim cập nhật ngay sau demo.

**Animation**
- Có vòng tròn quay quanh Pokémon.
- Có hạt sáng và glow.
- Sprite mới thay đúng thời điểm.
- Không còn particle/tween sau khi đóng scene.
- Thiếu asset không làm giả tiến hóa thành công.

**Save**
- Reload sau tiến hóa vẫn giữ dạng mới.
- Tim và Level không bị reset.
- Save cũ không crash.
- Không tạo bản sao trong Album/đội.

### Phase 7 — Build, regression và bàn giao

1. Chạy test hiện có của dự án.
2. Chạy lint/typecheck nếu có.
3. Chạy production build.
4. Sửa lỗi mới phát sinh.
5. Kiểm tra lại các thao tác vuốt ve, chăm sóc, đổi Pokémon, Album và save.
6. Cập nhật tài liệu kỹ thuật.
7. Báo cáo file đã sửa, test đã chạy và giới hạn còn lại.

Không tự tạo tên script test/build. Dùng đúng scripts thực tế trong `package.json`.

---

## 8. Ma trận kiểm thử chấp nhận

| Ca | Pokémon | Tim | Level | Kết quả mong đợi |
|---|---|---:|---:|---|
| 1 | Pokémon có rule 3 tim | 2 | Chưa max | Không tiến hóa |
| 2 | Pokémon có rule 3 tim | 3 | Chưa max | Cho phép tiến hóa |
| 3 | Pokémon có rule 5 tim | 3 | Chưa max | Không tiến hóa |
| 4 | Pokémon có rule 5 tim | 5 | Chưa max | Cho phép tiến hóa |
| 5 | Eevee | 4 | Chưa max | Không mở chọn dạng |
| 6 | Eevee | 5 | Chưa max | Hiện đúng 8 dạng |
| 7 | Eevee | 5 | Max | Chặn tiến hóa, không mở chọn dạng |
| 8 | Pokémon bất kỳ | Đủ mốc | Max | Chặn tiến hóa |
| 9 | Eevee đã tiến hóa | 5+ | Chưa max | Không thể chọn nhánh khác |
| 10 | Pokémon không có rule | Bất kỳ | Chưa max | Không có nút tiến hóa |
| 11 | Eevee | 5 | Chưa max | Hủy chọn: dữ liệu không đổi |
| 12 | Eevee | 5 | Chưa max | Xác nhận: lưu đúng một dạng đã chọn |

---

## 9. Tiêu chí hoàn thành (Definition of Done)

- [ ] Eevee đạt 5 tim có thể chọn chính xác một trong 8 dạng.
- [ ] Có đủ Vaporeon, Jolteon, Flareon, Espeon, Umbreon, Leafeon, Glaceon, Sylveon.
- [ ] Các Pokémon khác dùng mốc 3 hoặc 5 tim theo cấu hình.
- [ ] Pokémon Level tối đa không thể tiến hóa ở cả UI và logic.
- [ ] Nút demo +1 tim hoạt động trong development và không xuất hiện production.
- [ ] Animation có vòng tròn quay, hạt sáng, glow, flash và thay sprite.
- [ ] Không tiến hóa hai lần do double-click.
- [ ] Không mất tim, Level, ID cá thể hoặc dữ liệu chăm sóc.
- [ ] Save cũ tương thích.
- [ ] Không tạo Pokémon trùng trong Album/đội.
- [ ] Test, typecheck/lint (nếu có) và production build thành công.
- [ ] Báo cáo rõ asset còn thiếu, nếu có.

---

## 10. Prompt thực thi cho coding agent

Hãy triển khai tài liệu này trong repository hiện tại theo từng Phase, không sửa toàn bộ game và không đoán cấu trúc file.

Trước tiên:
1. Khảo sát repository và báo lại kiến trúc thực tế, file liên quan, cách lưu tim/Level/save và scripts có sẵn.
2. Nếu dự án không có Level, dừng trước khi tự ý thêm hệ thống Level mới; đề xuất cách tích hợp phù hợp.
3. Kiểm tra dữ liệu có đủ sprite/ID cho tám Eeveelution không. Không giả lập sprite bằng cách đổi tên ảnh của Eevee.
4. Sau khảo sát, triển khai logic và test trước, sau đó mới làm UI, animation và nút demo.
5. Giữ nguyên cơ chế vuốt ve hiện tại.
6. Không để nút demo xuất hiện trong production.
7. Chạy test và build thực tế, sửa lỗi, rồi báo cáo kết quả kèm danh sách file thay đổi.

Ưu tiên tính đúng đắn của dữ liệu và save hơn hiệu ứng hình ảnh. Nếu một yêu cầu chưa thể hoàn thành vì thiếu asset hoặc thiếu hệ thống nền, báo rõ và không đánh dấu hoàn thành giả.
