// Quyết định có bật camera không, và nhớ lựa chọn của người chơi.
// Game tự hỏi trước bằng hộp thoại của mình, rồi trình duyệt mới hỏi quyền.

export type CameraChoice = 'on' | 'off' | null;
export type CameraPermission = 'granted' | 'denied' | 'prompt' | 'unknown';

/**
 * none: chưa có model, chỉ dùng phím.
 * insecure: trang không chạy trên https hoặc localhost, trình duyệt không cho mở camera.
 * blocked: trình duyệt đang chặn camera cho trang này.
 * keyboard: người chơi đã chọn chơi bằng phím.
 * start: bật camera luôn (đã cho phép từ trước).
 * ask: hiện hộp thoại của game để hỏi.
 */
export type CameraPlan = 'none' | 'insecure' | 'blocked' | 'keyboard' | 'start' | 'ask';

export function planCamera(o: {
  hasModel: boolean;
  secure: boolean;
  permission: CameraPermission;
  choice: CameraChoice;
}): CameraPlan {
  if (!o.hasModel) return 'none';
  if (!o.secure) return 'insecure';
  if (o.permission === 'denied') return 'blocked';
  if (o.choice === 'off') return 'keyboard';
  if (o.choice === 'on' || o.permission === 'granted') return 'start';
  return 'ask';
}

const KEY = 'camera-choice';

export function loadChoice(): CameraChoice {
  try {
    const v = localStorage.getItem(KEY);
    return v === 'on' || v === 'off' ? v : null;
  } catch {
    return null;
  }
}

export function saveChoice(choice: CameraChoice) {
  try {
    if (choice) localStorage.setItem(KEY, choice);
    else localStorage.removeItem(KEY);
  } catch {
    // không lưu được thì lần sau hỏi lại
  }
}

/** Trang có được phép mở camera không (https hoặc localhost). */
export function secureForCamera(): boolean {
  return window.isSecureContext && Boolean(navigator.mediaDevices?.getUserMedia);
}

/** Hỏi trình duyệt quyền camera hiện tại mà không bật camera. Trình duyệt không hỗ trợ thì trả về 'unknown'. */
export async function queryCameraPermission(): Promise<CameraPermission> {
  try {
    const status = await navigator.permissions.query({ name: 'camera' as PermissionName });
    return status.state as CameraPermission;
  } catch {
    return 'unknown';
  }
}

/** Gọi fn mỗi khi người chơi đổi quyền camera trong cài đặt trình duyệt. */
export async function watchCameraPermission(fn: (p: CameraPermission) => void) {
  try {
    const status = await navigator.permissions.query({ name: 'camera' as PermissionName });
    status.addEventListener('change', () => fn(status.state as CameraPermission));
  } catch {
    // trình duyệt không hỗ trợ: bỏ qua
  }
}
