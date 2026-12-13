import { describe, expect, it } from 'vitest';
import { CombinedSource, type GestureReading } from './combinedSource';
import type { GestureLabel, GestureSource, Prediction } from './types';

/** Nguồn giả: test tự gọi emit() để phát kết quả. */
class Fake implements GestureSource {
  scores = [];
  emit: (p: Prediction) => void = () => {};
  stopped = 0;
  fail = false;
  async start(cb: (p: Prediction) => void) {
    if (this.fail) throw new Error('Không có camera');
    this.emit = cb;
  }
  stop() {
    this.stopped++;
  }
}

const p = (label: GestureLabel, at: number, confidence = 1): Prediction => ({ label, confidence, at });

async function setup() {
  const camera = new Fake();
  const keyboard = new Fake();
  const out: Prediction[] = [];
  const readings: GestureReading[] = [];
  const src = new CombinedSource(camera, keyboard, (r) => readings.push(r));
  await src.start((x) => out.push(x));
  return { camera, keyboard, out, readings, src };
}

describe('CombinedSource', () => {
  it('chỉ dùng webcam khi không giữ phím', async () => {
    const { camera, keyboard, out, readings } = await setup();
    camera.emit(p('gai_cam', 0, 0.9));
    keyboard.emit(p('khong_lam_gi', 50));
    camera.emit(p('gai_cam', 80, 0.92));
    expect(out.map((x) => x.label)).toEqual(['gai_cam', 'gai_cam']);
    expect(readings.every((r) => r.from === 'webcam')).toBe(true);
  });

  it('giữ phím thì phím thắng, thả ra thì về webcam', async () => {
    const { camera, keyboard, out, readings } = await setup();
    camera.emit(p('gai_cam', 0, 0.9));
    keyboard.emit(p('xoa_dau', 50));
    camera.emit(p('gai_cam', 80, 0.9));
    keyboard.emit(p('xoa_dau', 150));
    keyboard.emit(p('khong_lam_gi', 250));
    camera.emit(p('om_ma', 260, 0.95));
    expect(out.map((x) => x.label)).toEqual(['gai_cam', 'xoa_dau', 'xoa_dau', 'om_ma']);
    expect(readings.map((r) => r.from)).toEqual(['webcam', 'keyboard', 'keyboard', 'webcam']);
  });

  it('camera chưa sẵn sàng hoặc ngừng gửi hình thì bàn phím vẫn báo trạng thái', async () => {
    const { camera, keyboard, out } = await setup();
    keyboard.emit(p('khong_lam_gi', 0));
    camera.emit(p('gai_cam', 100, 0.9));
    keyboard.emit(p('khong_lam_gi', 200));
    keyboard.emit(p('khong_lam_gi', 700));
    expect(out.map((x) => [x.label, x.at])).toEqual([['khong_lam_gi', 0], ['gai_cam', 100], ['khong_lam_gi', 700]]);
  });

  it('webcam lỗi thì dừng cả hai và báo lỗi', async () => {
    const camera = new Fake();
    camera.fail = true;
    const keyboard = new Fake();
    const src = new CombinedSource(camera, keyboard);
    await expect(src.start(() => {})).rejects.toThrow('Không có camera');
    expect(camera.stopped).toBe(1);
    expect(keyboard.stopped).toBe(1);
  });
});
