// Bàn phím luôn chạy; webcam bật hoặc tắt riêng.
// Đang giữ phím hoặc nút thì phím thắng; thả ra thì dùng kết quả webcam.
import type { GestureSource, Prediction } from './types';
import type { Score } from './teachableSource';

/** Một lần nhận động tác, kèm nguồn để khung "Đang nhận" hiển thị. */
export interface GestureReading extends Prediction {
  from: 'webcam' | 'keyboard';
  /** Xác suất cả 6 nhãn, chỉ có khi nguồn là webcam. */
  scores?: readonly Score[];
}

/** Kết quả webcam cũ hơn số này thì coi như camera không còn gửi hình. */
export const CAMERA_STALE_MS = 500;

export interface CameraSource extends GestureSource {
  readonly scores: readonly Score[];
}

export class CombinedSource implements GestureSource {
  private camera: CameraSource | null;
  private keyboard: GestureSource;
  private onReading: (r: GestureReading) => void;
  private emit: (p: Prediction, from: GestureReading['from']) => void = () => {};
  private lastCamera: Prediction | null = null;
  private keyHeld = false;
  private cameraOn = false;

  constructor(camera: CameraSource | null, keyboard: GestureSource, onReading: (r: GestureReading) => void = () => {}) {
    this.camera = camera;
    this.keyboard = keyboard;
    this.onReading = onReading;
  }

  get hasCamera(): boolean {
    return this.camera !== null;
  }

  get cameraRunning(): boolean {
    return this.cameraOn;
  }

  /** Chỉ bật bàn phím. Camera bật riêng bằng enableCamera(). */
  async start(onPrediction: (p: Prediction) => void) {
    this.lastCamera = null;
    this.keyHeld = false;
    this.emit = (p, from) => {
      onPrediction(p);
      this.onReading({ ...p, from, scores: from === 'webcam' ? this.camera?.scores : undefined });
    };
    await this.keyboard.start((p) => {
      this.keyHeld = p.label !== 'khong_lam_gi';
      const cameraAlive = this.cameraOn && this.lastCamera !== null && p.at - this.lastCamera.at < CAMERA_STALE_MS;
      if (this.keyHeld || !cameraAlive) this.emit(p, 'keyboard');
    });
  }

  /** Bật camera. Lỗi thì camera tắt, bàn phím vẫn chạy, lỗi được ném ra để báo cho người chơi. */
  async enableCamera() {
    if (!this.camera || this.cameraOn) return;
    this.cameraOn = true;
    try {
      await this.camera.start((p) => {
        this.lastCamera = p;
        if (!this.keyHeld) this.emit(p, 'webcam');
      });
    } catch (err) {
      this.disableCamera();
      throw err;
    }
  }

  /** Tắt camera (đèn camera tắt), bàn phím vẫn chạy. */
  disableCamera() {
    this.camera?.stop();
    this.cameraOn = false;
    this.lastCamera = null;
  }

  stop() {
    this.disableCamera();
    this.keyboard.stop();
    this.keyHeld = false;
  }
}
