// Nguồn động tác bằng phím: giữ phím 1–5 hoặc giữ nút trên màn hình.
// Phát Prediction mỗi 100 ms với confidence 1; không giữ gì thì phát khong_lam_gi.
import type { GestureLabel, GestureSource, Prediction } from './types';
import { GESTURE_NAMES } from './labels';

/** Phím 1–5 theo bảng Động tác trong SPEC. Không giữ phím nào là Nghỉ. */
export const KEY_ORDER: readonly GestureLabel[] = [
  'gai_cam', 'choc_ma', 'om_ma', 'cung_tay', 'xoe_tay',
];

function labelFromKey(e: KeyboardEvent): GestureLabel | null {
  const m = e.code.match(/^(?:Digit|Numpad)([1-5])$/) ?? e.key.match(/^([1-5])$/);
  return m ? KEY_ORDER[Number(m[1]) - 1] : null;
}

export class KeyboardSource implements GestureSource {
  /** Các nhãn đang giữ, phần tử cuối là cái giữ gần nhất. */
  private held: GestureLabel[] = [];
  private timer = 0;
  private buttons = new Map<GestureLabel, HTMLButtonElement>();
  private container: HTMLElement | null;
  private intervalMs: number;

  constructor(container: HTMLElement | null = null, intervalMs = 100) {
    this.container = container;
    this.intervalMs = intervalMs;
  }

  async start(onPrediction: (p: Prediction) => void) {
    this.stop();
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.releaseAll);
    this.render();
    this.timer = window.setInterval(() => {
      const label = this.held[this.held.length - 1] ?? 'khong_lam_gi';
      onPrediction({ label, confidence: 1, at: performance.now() });
    }, this.intervalMs);
  }

  stop() {
    window.clearInterval(this.timer);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.releaseAll);
    this.held = [];
    this.buttons.clear();
    this.container?.replaceChildren();
  }

  private press(label: GestureLabel) {
    this.held = this.held.filter((l) => l !== label);
    this.held.push(label);
    this.buttons.get(label)?.classList.add('held');
  }

  private release(label: GestureLabel) {
    this.held = this.held.filter((l) => l !== label);
    this.buttons.get(label)?.classList.remove('held');
  }

  private releaseAll = () => {
    for (const l of [...this.held]) this.release(l);
  };

  private onKeyDown = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    const t = e.target as HTMLElement | null;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
    const label = labelFromKey(e);
    if (!label) return;
    e.preventDefault();
    if (!e.repeat) this.press(label);
  };

  private onKeyUp = (e: KeyboardEvent) => {
    const label = labelFromKey(e);
    if (label) this.release(label);
  };

  /** Vẽ dòng thông báo và 6 nút giữ vào ô được giao (#gp-keys). */
  private render() {
    if (!this.container) return;
    const note = document.createElement('div');
    note.className = 'kb-note';
    note.textContent = 'Giữ phím hoặc giữ nút';
    const grid = document.createElement('div');
    grid.className = 'kb-grid';
    KEY_ORDER.forEach((label, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'kb-btn';
      b.dataset.label = label;
      b.textContent = `${i + 1} ${GESTURE_NAMES[label]}`;
      b.title = `Giữ phím ${i + 1}: ${GESTURE_NAMES[label]}`;
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        b.setPointerCapture(e.pointerId);
        this.press(label);
      });
      const up = () => this.release(label);
      b.addEventListener('pointerup', up);
      b.addEventListener('pointercancel', up);
      b.addEventListener('lostpointercapture', up);
      b.addEventListener('contextmenu', (e) => e.preventDefault());
      this.buttons.set(label, b);
      grid.append(b);
    });
    // Ô Nghỉ: không bấm được, sáng lên khi không có động tác nào
    const rest = document.createElement('div');
    rest.className = 'kb-btn kb-rest';
    rest.dataset.label = 'khong_lam_gi';
    rest.textContent = GESTURE_NAMES.khong_lam_gi;
    rest.title = 'Thả phím hoặc hạ tay xuống là Nghỉ';
    grid.append(rest);
    this.container.replaceChildren(note, grid);
  }
}
