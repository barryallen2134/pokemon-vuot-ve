// Tạo biến CSS --p-* từ src/config/palette.ts lúc khởi động, để style.css không viết cứng mã màu.
import { PALETTE, SHADOW_ALPHA, cssVarName, type PaletteName } from '../config/palette';

export function applyPaletteCss(root: HTMLElement = document.documentElement) {
  for (const name of Object.keys(PALETTE) as PaletteName[]) {
    root.style.setProperty(cssVarName(name), PALETTE[name]);
  }
  root.style.setProperty('--p-shadow-alpha', String(SHADOW_ALPHA));
  // Bóng mờ dùng chung (màu bóng, trong suốt 28%)
  const s = PALETTE.shadow;
  const rgb = [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)).join(', ');
  root.style.setProperty('--p-shadow-soft', `rgba(${rgb}, ${SHADOW_ALPHA})`);
}
