// Điểm vào của phần nhận động tác. Màn chơi chỉ dùng `engine` (onPet, onThrow, setMode)
// và không biết động tác đến từ bàn phím hay webcam.
import { GestureEngine, TUNING } from './engine';
import { KeyboardSource } from './keyboardSource';
import type { GestureSource, Prediction } from './types';
import { TEACHABLE } from '../config/teachable';
import { toast } from '../ui/dom';
import { relayout } from '../ui/stage';
import { ENCOUNTER_UI } from '../config/encounterLayout';
import { params } from '../state/params';
import { GESTURE_NAMES } from './labels';

export const engine = new GestureEngine();

function webcamSlot(): HTMLElement {
  return document.getElementById('webcam-slot')!;
}

/** modelUrl trống thì dùng bàn phím. Khi có model, thay dòng ném lỗi theo mục 6 của SPEC. */
export function createGestureSource(): GestureSource {
  if (!TEACHABLE.modelUrl) return new KeyboardSource(webcamSlot());
  throw new Error('Chưa cài TeachableSource');
}

let source: GestureSource | null = null;
let starting: Promise<void> | null = null;

function handle(p: Prediction) {
  engine.push(p);
  updatePanel(p);
}

async function startInput() {
  let src: GestureSource | null = null;
  try {
    src = createGestureSource();
    await src.start(handle);
    source = src;
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    console.warn('Không bật được nguồn động tác, chuyển về bàn phím:', err);
    try {
      src?.stop();
    } catch {
      // bỏ qua lỗi khi dừng nguồn hỏng
    }
    const kb = new KeyboardSource(webcamSlot());
    await kb.start(handle);
    source = kb;
    toast(`Không bật được webcam (${reason}). Đang dùng bàn phím.`, 6000);
  }
}

/** Bật nguồn động tác một lần duy nhất (gọi lại nhiều lần không sao). */
export function ensureGestureInput(): Promise<void> {
  if (!starting) starting = startInput();
  return starting;
}

export function currentSource(): GestureSource | null {
  return source;
}

// ---------------------------------------------------------------------------
// Khung góc phải dưới: webcam-slot, nhãn hiện tại, thanh độ tin cậy
// ---------------------------------------------------------------------------

let lastLabel = '';
let lastConf = -1;

function updatePanel(p: Prediction) {
  const conf = Math.round(p.confidence * 100);
  if (p.label === lastLabel && conf === lastConf) return;
  lastLabel = p.label;
  lastConf = conf;
  const label = document.getElementById('gp-label');
  const bar = document.getElementById('gp-conf');
  if (label) {
    // Người chơi thấy tên tiếng Việt; phòng thử sprite thấy nhãn gốc và độ tin cậy để kiểm tra model
    if (params.lab) label.textContent = `${p.label} ${conf}%`;
    else if (p.label === 'khong_lam_gi') label.textContent = GESTURE_NAMES.khong_lam_gi;
    else label.textContent = source && !(source instanceof KeyboardSource) ? `${GESTURE_NAMES[p.label]} ${conf}%` : GESTURE_NAMES[p.label];
  }
  if (bar) {
    bar.style.width = `${conf}%`;
    bar.classList.toggle('ok', p.confidence >= TUNING.threshold && p.label !== 'khong_lam_gi');
  }
}

/**
 * Hiện hoặc ẩn khung động tác.
 * - 'side': khung nằm cạnh canvas, canvas chừa chỗ cho khung (Ở nhà, phòng thử sprite).
 * - 'dock': khung nằm trong canvas ở ô ENCOUNTER_UI.gesture, phóng cùng canvas (Làm quen).
 */
export function setGesturePanelVisible(visible: boolean, placement: 'side' | 'dock' = 'side') {
  const panel = document.getElementById('gesture-panel');
  if (!panel) return;
  if (panel.classList.contains('show') === visible && panel.dataset.placement === placement) return;
  panel.classList.toggle('show', visible);
  panel.dataset.placement = placement;
  if (placement === 'dock') {
    const g = ENCOUNTER_UI.gesture;
    panel.style.setProperty('--gx', `${g.x}px`);
    panel.style.setProperty('--gy', `${g.y}px`);
    panel.style.setProperty('--gw', `${g.w}px`);
    panel.style.setProperty('--gh', `${g.h}px`);
  }
  relayout();
}

/** Làm mờ các nút động tác không dùng ở bước hiện tại: vuốt ve, ném, hoặc đang chờ (mờ hết). */
export function setGesturePanelMode(mode: 'pet' | 'throw' | 'idle') {
  const panel = document.getElementById('gesture-panel');
  if (panel) panel.dataset.mode = mode;
}

/** Tạm che khung khi có hộp thoại lớn (Album) mà không đổi bố cục canvas. */
export function setGesturePanelCovered(covered: boolean) {
  document.getElementById('gesture-panel')?.classList.toggle('covered', covered);
}

/** Nút thu gọn khung webcam (giữ lại dòng nhãn). */
export function initGesturePanel() {
  const panel = document.getElementById('gesture-panel');
  const toggle = document.getElementById('gp-toggle');
  if (!panel || !toggle) return;
  toggle.addEventListener('click', () => {
    const collapsed = panel.classList.toggle('collapsed');
    toggle.textContent = collapsed ? 'mở' : 'thu gọn';
  });
}
