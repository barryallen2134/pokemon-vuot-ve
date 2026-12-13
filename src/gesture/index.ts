// Điểm vào của phần nhận động tác. Màn chơi chỉ dùng `engine` (onPet, onThrow, setMode)
// và không biết động tác đến từ bàn phím hay webcam.
// Bàn phím luôn chạy. Camera chỉ bật khi khung động tác đang hiện và người chơi đã đồng ý.
import { GestureEngine, TUNING } from './engine';
import { KEY_ORDER, KeyboardSource } from './keyboardSource';
import { CameraBlocked, CameraCancelled, TeachableSource } from './teachableSource';
import { CombinedSource, type GestureReading } from './combinedSource';
import {
  loadChoice, planCamera, queryCameraPermission, saveChoice, secureForCamera, watchCameraPermission,
} from './cameraConsent';
import { askCameraDialog, showBlockedHelp, closeCameraDialogs } from './cameraDialog';
import type { GestureLabel } from './types';
import { TEACHABLE } from '../config/teachable';
import { toast } from '../ui/dom';
import { relayout } from '../ui/stage';
import { ENCOUNTER_UI, type Rect } from '../config/encounterLayout';
import { params } from '../state/params';
import { GESTURE_NAMES } from './labels';

export const engine = new GestureEngine();

let source: CombinedSource | null = null;
let starting: Promise<void> | null = null;

async function startInput() {
  const keyboard = new KeyboardSource(document.getElementById('gp-keys'));
  const camera = TEACHABLE.modelUrl
    ? new TeachableSource(TEACHABLE.modelUrl, document.getElementById('gp-cam-video')!, TEACHABLE.classMap)
    : null;
  const src = new CombinedSource(camera, keyboard, showReading);
  await src.start((p) => engine.push(p));
  source = src;
  setCameraState(camera ? 'off' : 'none');
  if (camera) {
    void watchCameraPermission((perm) => {
      if (perm === 'granted' && loadChoice() !== 'off') void syncCamera();
      if (perm === 'denied') {
        source?.disableCamera();
        setCameraState('blocked');
      }
    });
  }
}

/** Bật bàn phím một lần duy nhất (gọi lại nhiều lần không sao). Camera do khung động tác quyết định. */
export function ensureGestureInput(): Promise<void> {
  if (!starting) starting = startInput();
  return starting;
}

export function currentSource(): CombinedSource | null {
  return source;
}

// ---------------------------------------------------------------------------
// Camera: hỏi trước bằng hộp thoại của game, bật khi khung hiện, tắt khi khung ẩn
// ---------------------------------------------------------------------------

let askedThisSession = false;
let syncToken = 0;

function panelVisible(): boolean {
  const panel = document.getElementById('gesture-panel');
  return Boolean(panel?.classList.contains('show') && !panel.classList.contains('covered'));
}

/**
 * Đưa camera về đúng trạng thái. userAsked = người chơi vừa bấm "Bật camera":
 * không hỏi lại, và nếu trình duyệt đang chặn thì chỉ cách mở.
 */
async function syncCamera(userAsked = false) {
  const token = ++syncToken;
  const stale = () => token !== syncToken;
  await ensureGestureInput();
  const src = source;
  if (!src?.hasCamera || stale()) return;
  if (!panelVisible()) {
    src.disableCamera();
    if (cameraState === 'on' || cameraState === 'loading') setCameraState('off');
    return;
  }
  if (src.cameraRunning) return;

  const plan = planCamera({
    hasModel: true,
    secure: secureForCamera(),
    permission: await queryCameraPermission(),
    choice: userAsked ? 'on' : loadChoice(),
  });
  if (stale()) return;
  if (plan === 'insecure' || plan === 'blocked' || plan === 'keyboard') {
    setCameraState(plan === 'keyboard' ? 'off' : plan);
    if (plan === 'blocked' && userAsked) showBlockedHelp();
    return;
  }
  if (plan === 'ask') {
    if (askedThisSession) {
      setCameraState('off');
      return;
    }
    askedThisSession = true;
    const answer = await askCameraDialog();
    if (answer === 'closed') {
      askedThisSession = false; // đổi màn khi chưa trả lời: lần sau hỏi lại
      return;
    }
    if (stale()) return;
    if (answer === null) {
      setCameraState('off'); // Esc: lần sau mở game hỏi lại
      return;
    }
    saveChoice(answer ? 'on' : 'off');
    if (!answer) {
      setCameraState('off');
      return;
    }
  }

  setCameraState('loading');
  try {
    await src.enableCamera();
    if (stale() || !panelVisible()) {
      if (!stale()) src.disableCamera();
      return;
    }
    saveChoice('on');
    setCameraState('on');
  } catch (err) {
    if (err instanceof CameraCancelled || stale()) return;
    if (err instanceof CameraBlocked) {
      setCameraState('blocked');
      showBlockedHelp();
      return;
    }
    setCameraState('off');
    const reason = err instanceof Error ? err.message : String(err);
    toast(`Không bật được camera (${reason}). Đang dùng phím.`, 6000);
  }
}

/** Người chơi bấm "Bật camera" trong khung động tác. */
export function turnCameraOn() {
  saveChoice('on');
  void syncCamera(true);
}

/** Người chơi bấm "Tắt camera": nhớ lựa chọn, lần sau không tự bật. */
export function turnCameraOff() {
  saveChoice('off');
  syncToken++;
  source?.disableCamera();
  setCameraState('off');
}

// ---------------------------------------------------------------------------
// Khung "Đang nhận": động tác game đang thấy, từ webcam hay từ phím, chắc chắn đến đâu
// ---------------------------------------------------------------------------

/** none: chưa có model. off: có model, camera đang tắt. blocked: trình duyệt chặn. insecure: cần https. */
type CameraState = 'none' | 'off' | 'loading' | 'on' | 'blocked' | 'insecure';
let cameraState: CameraState = 'none';

const CAMERA_LABEL: Record<CameraState, string> = {
  none: '',
  off: 'Bật camera',
  loading: 'Đang bật...',
  on: '',
  blocked: 'Camera bị chặn',
  insecure: '',
};
let lastShown = '';

function setCameraState(state: CameraState) {
  cameraState = state;
  const now = document.getElementById('gp-now');
  if (now) now.dataset.camera = state;
  lastShown = '';
  setText('gp-cam-label', CAMERA_LABEL[state]);
  const cam = document.getElementById('gp-cam');
  if (cam) {
    cam.title = state === 'on' ? 'Phóng to camera' : state === 'blocked' ? 'Cách mở lại camera' : 'Bật camera';
    cam.setAttribute('aria-label', cam.title);
  }
  if (state !== 'on') document.getElementById('gesture-panel')?.classList.remove('cam-large');
  if (state !== 'on') setText('gp-from', keyboardHint());
}

/** Dòng phụ khi không có động tác từ phím. */
function keyboardHint(): string {
  switch (cameraState) {
    case 'loading':
      return 'Đang bật camera...';
    case 'on':
      return 'Camera chưa gửi hình';
    case 'insecure':
      return 'Cần https để bật camera';
    default:
      return 'Giữ phím 1–5 hoặc nút';
  }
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
      detail = none ? keyboardHint() : `Phím ${KEY_ORDER.indexOf(r.label) + 1}`;
    } else if (none) detail = `Webcam · ${conf}%`;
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
    // Ô của động tác đang nhận (kể cả Nghỉ) sáng lên trong lưới nút
    const shown = sure || r.from === 'keyboard' ? r.label : 'khong_lam_gi';
    document.querySelectorAll<HTMLElement>('#gp-keys .kb-btn').forEach((b) => b.classList.toggle('now', b.dataset.label === shown));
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
 * Hiện hoặc ẩn khung động tác. Khung hiện thì camera bật (nếu người chơi đồng ý), khung ẩn thì camera tắt.
 * - 'side': khung nằm cạnh canvas, canvas chừa chỗ cho khung (phòng thử sprite).
 * - 'dock': khung nằm trong canvas ở ô `rect`, phóng cùng canvas (Làm quen, Ở nhà).
 */
export function setGesturePanelVisible(visible: boolean, placement: 'side' | 'dock' = 'side', rect: Rect = ENCOUNTER_UI.gesture) {
  const panel = document.getElementById('gesture-panel');
  if (!panel) return;
  const pos = `${rect.x},${rect.y},${rect.w},${rect.h}`;
  const same = panel.classList.contains('show') === visible && panel.dataset.placement === placement
    && (placement !== 'dock' || panel.dataset.rect === pos);
  if (!same) {
    panel.classList.toggle('show', visible);
    panel.dataset.placement = placement;
    if (placement === 'dock') {
      panel.dataset.rect = pos;
      panel.style.setProperty('--gx', `${rect.x}px`);
      panel.style.setProperty('--gy', `${rect.y}px`);
      panel.style.setProperty('--gw', `${rect.w}px`);
      panel.style.setProperty('--gh', `${rect.h}px`);
    }
    relayout();
  }
  if (!visible) closeCameraDialogs();
  void syncCamera();
}

/** Làm mờ các nút động tác không dùng ở bước hiện tại: vuốt ve, ném, hoặc đang chờ (mờ hết). */
export function setGesturePanelMode(mode: 'pet' | 'throw' | 'idle') {
  const panel = document.getElementById('gesture-panel');
  if (panel) panel.dataset.mode = mode;
}

/** Tạm che khung khi có hộp thoại lớn (Album) mà không đổi bố cục canvas. Camera tắt trong lúc che. */
export function setGesturePanelCovered(covered: boolean) {
  document.getElementById('gesture-panel')?.classList.toggle('covered', covered);
  void syncCamera();
}

/** Nút thu gọn lưới nút; bấm ô camera để bật, phóng to, hoặc xem cách mở lại khi bị chặn. */
export function initGesturePanel() {
  const panel = document.getElementById('gesture-panel');
  const toggle = document.getElementById('gp-toggle');
  const cam = document.getElementById('gp-cam');
  const off = document.getElementById('gp-cam-off');
  panel?.style.setProperty('--gp-threshold', `${TUNING.threshold * 100}%`);
  cam?.addEventListener('click', () => {
    if (cameraState === 'on') panel?.classList.toggle('cam-large');
    else if (cameraState === 'off' || cameraState === 'blocked') turnCameraOn();
  });
  off?.addEventListener('click', () => turnCameraOff());
  if (!panel || !toggle) return;
  toggle.addEventListener('click', () => {
    const collapsed = panel.classList.toggle('collapsed');
    toggle.textContent = collapsed ? 'mở' : 'thu gọn';
  });
}
