import { describe, expect, it } from 'vitest';
import { CombinedSource, type GestureReading } from './combinedSource';
import type { GestureLabel, GestureSource, Prediction } from './types';

/** Nguồn giả: test tự gọi emit() để phát kết quả. */
class Fake implements GestureSource {
  scores = [];
  emit: (p: Prediction) => void = () => {};
  started = 0;
  stopped = 0;
  fail = false;
  async start(cb: (p: Prediction) => void) {
    if (this.fail) throw new Error('Không có camera');
    this.started++;
    this.emit = cb;
  }
  stop() {
    this.stopped++;
  }
}

const p = (label: GestureLabel, at: number, confidence = 1): Prediction => ({ label, confidence, at });

async function setup(withCamera = true) {
  const camera = new Fake();
  const keyboard = new Fake();
  const out: Prediction[] = [];
  const readings: GestureReading[] = [];
  const src = new CombinedSource(withCamera ? camera : null, keyboard, (r) => readings.push(r));
  await src.start((x) => out.push(x));
  return { camera, keyboard, out, readings, src };
}

describe('CombinedSource', () => {
  it('bắt đầu chỉ có bàn phím, camera chưa bật', async () => {
    const { camera, keyboard, out, src } = await setup();
    expect(camera.started).toBe(0);
    expect(src.cameraRunning).toBe(false);
    keyboard.emit(p('om_ma', 0));
    expect(out.map((x) => x.label)).toEqual(['om_ma']);
  });

  it('bật camera rồi: chỉ dùng webcam khi không giữ phím', async () => {
    const { camera, keyboard, out, readings, src } = await setup();
    await src.enableCamera();
    camera.emit(p('gai_cam', 0, 0.9));
    keyboard.emit(p('khong_lam_gi', 50));
    camera.emit(p('gai_cam', 80, 0.92));
    expect(out.map((x) => x.label)).toEqual(['gai_cam', 'gai_cam']);
    expect(readings.every((r) => r.from === 'webcam')).toBe(true);
  });

  it('giữ phím thì phím thắng, thả ra thì về webcam', async () => {
    const { camera, keyboard, out, readings, src } = await setup();
    await src.enableCamera();
    camera.emit(p('gai_cam', 0, 0.9));
    keyboard.emit(p('choc_ma', 50));
    camera.emit(p('gai_cam', 80, 0.9));
    keyboard.emit(p('choc_ma', 150));
    keyboard.emit(p('khong_lam_gi', 250));
    camera.emit(p('om_ma', 260, 0.95));
    expect(out.map((x) => x.label)).toEqual(['gai_cam', 'choc_ma', 'choc_ma', 'om_ma']);
    expect(readings.map((r) => r.from)).toEqual(['webcam', 'keyboard', 'keyboard', 'webcam']);
  });

  it('camera ngừng gửi hình thì bàn phím báo Nghỉ', async () => {
    const { camera, keyboard, out, src } = await setup();
    await src.enableCamera();
    camera.emit(p('gai_cam', 100, 0.9));
    keyboard.emit(p('khong_lam_gi', 200));
    keyboard.emit(p('khong_lam_gi', 700));
    expect(out.map((x) => [x.label, x.at])).toEqual([['gai_cam', 100], ['khong_lam_gi', 700]]);
  });

  it('tắt camera thì về bàn phím ngay, bật lại được', async () => {
    const { camera, keyboard, out, src } = await setup();
    await src.enableCamera();
    src.disableCamera();
    expect(camera.stopped).toBe(1);
    keyboard.emit(p('khong_lam_gi', 10));
    expect(out.map((x) => x.label)).toEqual(['khong_lam_gi']);
    await src.enableCamera();
    expect(camera.started).toBe(2);
  });

  it('camera lỗi thì chỉ tắt camera, bàn phím vẫn chạy', async () => {
    const { camera, keyboard, out, src } = await setup();
    camera.fail = true;
    await expect(src.enableCamera()).rejects.toThrow('Không có camera');
    expect(src.cameraRunning).toBe(false);
    expect(keyboard.stopped).toBe(0);
    keyboard.emit(p('cung_tay', 0));
    expect(out.map((x) => x.label)).toEqual(['cung_tay']);
  });

  it('không có model thì enableCamera không làm gì', async () => {
    const { src } = await setup(false);
    await src.enableCamera();
    expect(src.hasCamera).toBe(false);
    expect(src.cameraRunning).toBe(false);
  });
});
