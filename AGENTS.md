# Luật cho AI khi sửa dự án này

0. **Đọc cả SPEC.md và UPGRADE.md, khi khác nhau thì UPGRADE thắng. Giữ engine và cấu trúc hiện có, không viết lại từ đầu. Không sửa types.ts và engine.ts.**
1. **Luôn đọc `docs/SPEC.md` trước** khi viết hoặc sửa code. SPEC là nguồn sự thật cho luật chơi, bảng biểu cảm và con số cân bằng.
2. **Không sửa `src/gesture/types.ts` và `src/gesture/engine.ts`.** Hai file này chép nguyên văn từ SPEC. Ngoại lệ duy nhất: được chỉnh các số trong `TUNING` của `engine.ts` sau khi gắn model Teachable Machine.
3. **Màn chơi (`src/scenes/`) không được gọi trực tiếp bàn phím, webcam hay Teachable Machine để nhận động tác.** Màn chơi chỉ nghe `engine.onPet` và `engine.onThrow` (lấy `engine` từ `src/gesture/index.ts`). Phím tắt cho nút bấm giao diện (ví dụ phím B để "Lấy bóng") thì được phép.
4. **Mọi con số cân bằng nằm trong `src/config/`** (`balance.ts`, `pokemon.ts`), trừ `TUNING` trong `engine.ts`.
5. Khi rời một scene phải đặt lại `engine.onPet`, `engine.onThrow` và gọi `engine.setMode('pet')`.
6. Đường dẫn tới file trong `public/` phải đi qua `import.meta.env.BASE_URL` (hàm `assetUrl` trong `src/ui/dom.ts`), không bắt đầu bằng `/`.
7. Đổi bảng biểu cảm thì sửa cả `src/config/pokemon.ts` lẫn bảng trong `docs/SPEC.md`, rồi chạy lại `npm run assets`.
8. Chỉ sửa đúng file được yêu cầu. Giải thích nguyên nhân trước khi sửa lỗi.
9. Giao diện màn Làm quen theo docs/FIX-ENCOUNTER.md. Vị trí các khối chỉ sửa trong src/config/encounterLayout.ts. Không viết tọa độ trực tiếp trong Encounter.ts.
10. Đọc docs/NANG-CAP-NHA.md trước khi sửa màn Ở nhà, quà trang trí và camera. Vị trí khung ở màn Ở nhà chỉ sửa trong src/config/homeLayout.ts, ô đặt đồ chỉ sửa trong src/config/decor.ts.

## Lệnh

| Lệnh | Việc |
| --- | --- |
| `npm run dev` | Chạy thử ở máy |
| `npm run build` | Kiểm tra kiểu TypeScript và build ra `dist/` |
| `npm test` | Chạy test vitest |
| `npm run assets` | Tải lại sprite từ PMDCollab vào `public/assets/pmd/` |

## Tham số URL

| Tham số | Tác dụng |
| --- | --- |
| `?lab=1` | Mở phòng thử sprite |
| `?debug=1` | Có sẵn cả 7 Pokémon ở nhà |

## Teachable Machine

- Model nằm trong `public/model/` (file tải về từ Teachable Machine), link đặt ở `src/config/teachable.ts`.
- Tên class trên Teachable Machine khác nhãn game thì thêm vào `classMap` trong `src/config/teachable.ts`, không đổi tên nhãn trong code.
- Game có 6 nhãn, khớp 6 class của model: `gai_cam`, `choc_ma`, `om_ma`, `cung_tay`, `xoe_tay`, `khong_lam_gi` (Nghỉ). Đã bỏ `xoa_dau` (docs/NANG-CAP-NHA.md Bước 1).
- Camera chỉ bật khi khung động tác đang hiện và người chơi đã đồng ý trong hộp thoại của game (`src/gesture/cameraConsent.ts`, `cameraDialog.ts`). Màn chơi không tự gọi camera.
- Webcam và phím 1–5 chạy cùng lúc (`src/gesture/combinedSource.ts`): đang giữ phím thì phím thắng. Khung "Đang nhận" ở `src/gesture/index.ts`.
- Mở `?lab=1` để xem xác suất của cả 6 nhãn khi kiểm tra model.
