// Điểm vào của phần nhận động tác. Màn chơi chỉ dùng `engine` (onPet, onThrow, setMode)
// và không biết động tác đến từ bàn phím hay webcam.
import { GestureEngine, TUNING } from './engine';
import { KEY_ORDER, KeyboardSource } from './keyboardSource';
import { TeachableSource } from './teachableSource';
import { CombinedSource, type GestureReading } from './combinedSource';
import type { GestureLabel, GestureSource, Prediction } from './types';
import { TEACHABLE } from '../config/teachable';
import { toast } from '../ui/dom';
import { relayout } from '../ui/stage';
import { ENCOUNTER_UI } from '../config/encounterLayout';
import { params } from '../state/params';
import { GESTURE_NAMES } from './labels';

export const engine = new GestureEngine();

function cameraSlot(): HTMLElement {
  return document.getElementById('gp-cam')!;
}

function keysSlot(): HTMLElement {
  return document.getElementById('gp-keys')!;
}

/** modelUrl trống thì chỉ dùng bàn phím. Có model thì webcam và bàn phím chạy cùng lúc. */
export function createGestureSource(): GestureSource {
  const keyboard = new KeyboardSource(keysSlot());
  if (!TEACHABLE.modelUrl) return keyboard;
  return new CombinedSource(new TeachableSource(TEACHABLE.modelUrl, cameraSlot(), TEACHABLE.classMap), keyboard, showReading);
}

let source: GestureSource | null = null;
let starting: Promise<void> | null = null;

/** Nguồn chỉ có bàn phím: tự báo cho khung "Đang nhận". */
function handleKeyboard(p: Prediction) {
  engine.push(p);
  showReading({ ...p, from: 'keyboard' });
}

async function startInput() {
  let src: GestureSource | null = null;
  const useCamera = Boolean(TEACHABLE.modelUrl);
  setCameraState(useCamera ? 'loading' : 'off');
  try {
    src = createGestureSource();
    // CombinedSource tự báo cho khung "Đang nhận" qua showReading
    await src.start(useCamera ? (p) => engine.push(p) : handleKeyboard);
    source = src;
    setCameraState(useCamera ? 'on' : 'off');
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    console.warn('Không bật được nguồn động tác, chuyển về bàn phím:', err);
    try {
      src?.stop();
    } catch {
      // bỏ qua lỗi khi dừng nguồn hỏng
    }
    const kb = new KeyboardSource(keysSlot());
    await kb.start(handleKeyboard);
    source = kb;
    setCameraState('off');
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
// Khung "Đang nhận": động tác game đang thấy, từ webcam hay từ phím, chắc chắn đến đâu
// ---------------------------------------------------------------------------

type CameraState = 'off' | 'loading' | 'on';
let cameraState: CameraState = 'off';
let lastShown = '';

function setCameraState(state: CameraState) {
  cameraState = state;
  const now = document.getElementById('gp-now');
  if (now) now.dataset.camera = state;
  lastShown = '';
  if (state === 'loading') setText('gp-from', 'Đang bật camera...');
  if (state === 'off') document.getElementById('gesture-panel')?.classList.remove('cam-large');
}

function setText(id: string, text: string) {
  const el = document.getElementById(id);
  if (el && el.textContent !== text) el.textContent = text;
}

/** Động tác này có dùng được ở bước hiện tại không (theo setGesturePanelMode). */
function usableNow(label: GestureLabel): boolean {
  const mode = document.getElementById('gesture-panel')?.dataset.mode ?? 'pet';
  if (mode === 'idle') return false;
  if (mode === 'throw') return label === 'cung_tay' || label === 'xoe_tay';
  return label !== 'xoe_tay';
}

function showReading(r: GestureReading) {
  const now = document.getElementById('gp-now');
  if (!now) return;
  const conf = Math.round(r.confidence * 100);
  const none = r.label === 'khong_lam_gi';
  const sure = r.confidence >= TUNING.threshold;
  const usable = none || usableNow(r.label);
  const key = `${r.from}|${r.label}|${conf}|${usable}|${cameraState}`;
  if (key !== lastShown) {
    lastShown = key;
    let detail: string;
    if (r.from === 'keyboard') {
      if (!none) detail = `Phím ${KEY_ORDER.indexOf(r.label) + 1}`;
      else if (cameraState === 'loading') detail = 'Đang bật camera...';
      else if (cameraState === 'on') detail = 'Camera chưa gửi hình';
      else detail = 'Giữ phím 1–6 hoặc nút';
    } else if (none) detail = `Không thấy tay · ${conf}%`;
    else if (!sure) detail = `Chưa chắc · ${conf}%`;
    else detail = `Webcam · ${conf}%`;
    if (!none && sure && !usable) detail = 'Chưa dùng lúc này';

    setText('gp-name', params.lab ? r.label : GESTURE_NAMES[r.label]);
    setText('gp-from', detail);
    now.dataset.from = r.from;
    now.dataset.label = r.label;
    now.dataset.state = none ? 'none' : !sure ? 'weak' : usable ? 'ok' : 'unused';
    const bar = document.getElementById('gp-conf');
    if (bar) bar.style.width = `${none && r.from === 'keyboard' ? 0 : conf}%`;
  }
  if (params.lab) showScores(r.scores);
}

/** Phòng thử sprite (?lab=1): xác suất của cả 7 nhãn từ webcam. */
function showScores(scores: GestureReading['scores']) {
  const box = document.getElementById('gp-scores');
  if (!box) return;
  box.hidden = !scores?.length;
  if (!scores?.length) return;
  if (box.childElementCount !== scores.length) {
    box.replaceChildren(
      ...scores.map((s) => {
        const row = document.createElement('div');
        row.className = 'gp-score';
        row.dataset.label = s.label;
        row.innerHTML = '<span></span><i><b></b></i><span></span>';
        row.children[0].textContent = s.label;
        return row;
      }),
    );
  }
  scores.forEach((s, i) => {
    const row = box.children[i] as HTMLElement;
    const pct = Math.round(s.probability * 100);
    (row.querySelector('b') as HTMLElement).style.width = `${pct}%`;
    row.children[2].textContent = `${pct}%`;
    row.classList.toggle('ok', s.probability >= TUNING.threshold);
  });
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

/** Nút thu gọn 6 nút động tác (giữ lại khung "Đang nhận"), bấm ảnh camera để phóng to. */
export function initGesturePanel() {
  const panel = document.getElementById('gesture-panel');
  const toggle = document.getElementById('gp-toggle');
  const cam = document.getElementById('gp-cam');
  panel?.style.setProperty('--gp-threshold', `${TUNING.threshold * 100}%`);
  cam?.addEventListener('click', () => {
    const large = panel?.classList.toggle('cam-large') ?? false;
    cam.title = large ? 'Thu nhỏ camera' : 'Phóng to camera';
    cam.setAttribute('aria-label', cam.title);
  });
  if (!panel || !toggle) return;
  toggle.addEventListener('click', () => {
    const collapsed = panel.classList.toggle('collapsed');
    toggle.textContent = collapsed ? 'mở' : 'thu gọn';
  });
}
