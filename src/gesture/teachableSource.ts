// Nguồn động tác từ webcam qua model Teachable Machine (Image Project).
// Thư viện tải từ CDN lúc chạy, không cần cài thêm gói npm.
import { LABELS } from './types';
import type { GestureLabel, GestureSource, Prediction } from './types';
import { mapClasses } from './classMap';
import { queryCameraPermission } from './cameraConsent';

const SCRIPTS = [
  'https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@1.3.1/dist/tf.min.js',
  'https://cdn.jsdelivr.net/npm/@teachablemachine/image@0.8.3/dist/teachablemachine-image.min.js',
];

/** Cỡ ảnh đưa vào model, đúng cỡ Teachable Machine dùng khi train. */
const CAMERA_SIZE = 224;
/** Nghỉ giữa hai lần đoán, khoảng 10 lần mỗi giây. */
const PREDICT_EVERY_MS = 80;

function loadScript(src: string): Promise<void> {
  if (document.querySelector(`script[src="${src}"]`)) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = () => resolve();
    s.onerror = () => {
      s.remove();
      reject(new Error(`Không tải được ${src}`));
    };
    document.head.appendChild(s);
  });
}

/** Model đã tải, dùng lại khi bật camera lần sau (không tải lại 2 MB). */
const models = new Map<string, Promise<any>>();

function loadModel(base: string): Promise<any> {
  const cached = models.get(base);
  if (cached) return cached;
  const tmImage = (window as any).tmImage;
  const m: Promise<any> = tmImage.load(base + 'model.json', base + 'metadata.json');
  models.set(base, m);
  m.catch(() => models.delete(base));
  return m;
}

/** Người chơi hoặc trình duyệt đã chặn quyền dùng camera. */
export class CameraBlocked extends Error {
  constructor() {
    super('trình duyệt đang chặn camera');
  }
}

/** Đổi lỗi của getUserMedia thành câu dễ hiểu. */
async function cameraError(err: unknown): Promise<Error> {
  const name = (err as { name?: string })?.name ?? '';
  if (name === 'NotAllowedError' || name === 'SecurityError') {
    if ((await queryCameraPermission()) === 'denied') return new CameraBlocked();
    return new Error('bạn chưa cho phép dùng camera');
  }
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return new Error('không tìm thấy camera');
  if (name === 'NotReadableError' || name === 'AbortError') return new Error('camera đang được app khác dùng');
  return new Error('không mở được camera');
}

/** Lỗi khi stop() được gọi trong lúc đang bật camera. */
export class CameraCancelled extends Error {
  constructor() {
    super('đã tắt camera');
  }
}

export interface Score {
  label: GestureLabel;
  probability: number;
}

export class TeachableSource implements GestureSource {
  /** Xác suất của 6 nhãn ở lần đoán gần nhất, theo thứ tự LABELS. */
  scores: Score[] = [];
  private webcam: any = null;
  private running = false;
  /** Tăng mỗi lần stop(), để lần bật đang dở biết mình đã bị hủy. */
  private session = 0;
  private timer = 0;
  /** Nhãn game không có class trong model (chỉ dùng được bằng phím). */
  missing: GestureLabel[] = [];
  private modelUrl: string;
  private classMap: Readonly<Record<string, GestureLabel>>;
  private container: HTMLElement;

  constructor(modelUrl: string, container: HTMLElement, classMap: Readonly<Record<string, GestureLabel>> = {}) {
    this.modelUrl = modelUrl;
    this.classMap = classMap;
    this.container = container;
  }

  async start(onPrediction: (p: Prediction) => void) {
    const session = ++this.session;
    const check = () => {
      if (session !== this.session) throw new CameraCancelled();
    };
    for (const src of SCRIPTS) await loadScript(src);
    const tmImage = (window as any).tmImage;
    const base = this.modelUrl.replace(/\/?$/, '/');
    let model: any;
    try {
      model = await loadModel(base);
    } catch {
      throw new Error('không tải được model, hãy kiểm tra link trong src/config/teachable.ts');
    }
    check();

    const names: string[] = model.getClassLabels();
    const { labels, missing } = mapClasses(names, this.classMap);
    this.missing = missing;
    if (missing.length) console.info(`Model chưa có: ${missing.join(', ')}. Các động tác này chỉ dùng phím.`);

    if (!navigator.mediaDevices?.getUserMedia) throw new Error('trình duyệt chỉ mở camera trên https hoặc localhost');
    // Tự mở camera (không dùng webcam.setup()) để biết vì sao lỗi: thư viện gộp mọi lỗi thành một câu.
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { width: CAMERA_SIZE, height: CAMERA_SIZE, aspectRatio: 1, facingMode: 'user', frameRate: 24 },
      });
    } catch (err) {
      if (session !== this.session) throw new CameraCancelled();
      throw await cameraError(err);
    }
    const video = document.createElement('video');
    video.srcObject = stream;
    video.width = CAMERA_SIZE;
    video.height = CAMERA_SIZE;
    video.muted = true;
    video.playsInline = true; // iPhone: không bật toàn màn hình
    const canvas = document.createElement('canvas');
    canvas.width = CAMERA_SIZE;
    canvas.height = CAMERA_SIZE;
    const webcam = new tmImage.Webcam(CAMERA_SIZE, CAMERA_SIZE, true); // true = lật như gương
    webcam.webcam = video;
    webcam.canvas = canvas;
    this.webcam = webcam;
    if (session !== this.session) {
      stream.getTracks().forEach((t) => t.stop());
      throw new CameraCancelled();
    }
    await webcam.play();
    this.container.replaceChildren(this.webcam.canvas);
    this.running = true;

    const loop = async () => {
      if (!this.running) return;
      this.webcam.update();
      const result: { className: string; probability: number }[] = await model.predict(this.webcam.canvas);
      if (!this.running) return;
      // model.predict trả kết quả theo đúng thứ tự class trong model
      this.scores = LABELS.map((label) => ({
        label,
        probability: result.reduce((sum, r, i) => (labels[i] === label ? sum + r.probability : sum), 0),
      }));
      const best = this.scores.reduce((a, b) => (b.probability > a.probability ? b : a));
      onPrediction({ label: best.label, confidence: best.probability, at: performance.now() });
      this.timer = window.setTimeout(loop, PREDICT_EVERY_MS);
    };
    void loop();
  }

  stop() {
    this.session++;
    this.running = false;
    window.clearTimeout(this.timer);
    try {
      this.webcam?.stop();
    } catch {
      // camera chưa mở được thì không có gì để tắt
    }
    this.webcam = null;
    this.scores = [];
    this.container.replaceChildren();
  }
}
