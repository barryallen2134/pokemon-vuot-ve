import { defineConfig } from 'vite';

export default defineConfig({
  // './' để deploy vào thư mục con (GitHub Pages) không bị lỗi đường dẫn
  base: './',
  build: {
    // Phaser nặng khoảng 1,2 MB, tắt cảnh báo chunk lớn
    chunkSizeWarningLimit: 2000,
  },
});
