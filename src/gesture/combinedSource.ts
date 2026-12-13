// Webcam và bàn phím chạy cùng lúc.
// Đang giữ phím hoặc nút thì phím thắng; thả ra thì dùng kết quả webcam.
import type { GestureSource, Prediction } from './types';
import type { Score } from './teachableSource';

/** Một lần nhận động tác, kèm nguồn để khung "Đang nhận" hiển thị. */
export interface GestureReading extends Prediction {
  from: 'webcam' | 'keyboard';
  /** Xác suất cả 7 nhãn, chỉ có khi nguồn là webcam. */
  scores?: readonly Score[];
}

/** Kết quả webcam cũ hơn số này thì coi như camera không còn gửi hình. */
export const CAMERA_STALE_MS = 500;

export interface CameraSource extends GestureSource {
  readonly scores: readonly Score[];
}

export class CombinedSource implements GestureSource {
  private camera: CameraSource;
  private keyboard: GestureSource;
  private onReading: (r: GestureReading) => void;
  private lastCamera: Prediction | null = null;
  private keyHeld = false;

  constructor(camera: CameraSource, keyboard: GestureSource, onReading: (r: GestureReading) => void = () => {}) {
    this.camera = camera;
    this.keyboard = keyboard;
    this.onReading = onReading;
  }

  /** Bàn phím dùng được ngay; webcam bật sau khi model tải xong. Webcam lỗi thì ném lỗi ra ngoài. */
  async start(onPrediction: (p: Prediction) => void) {
    this.lastCamera = null;
    this.keyHeld = false;
    const emit = (p: Prediction, from: GestureReading['from']) => {
      onPrediction(p);
      this.onReading({ ...p, from, scores: from === 'webcam' ? this.camera.scores : undefined });
    };
    await this.keyboard.start((p) => {
      this.keyHeld = p.label !== 'khong_lam_gi';
      const cameraAlive = this.lastCamera !== null && p.at - this.lastCamera.at < CAMERA_STALE_MS;
      if (this.keyHeld || !cameraAlive) emit(p, 'keyboard');
    });
    try {
      await this.camera.start((p) => {
        this.lastCamera = p;
        if (!this.keyHeld) emit(p, 'webcam');
      });
    } catch (err) {
      this.stop();
      throw err;
    }
  }

  stop() {
    this.camera.stop();
    this.keyboard.stop();
    this.lastCamera = null;
    this.keyHeld = false;
  }
}
