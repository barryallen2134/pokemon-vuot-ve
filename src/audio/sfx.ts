// Hiệu ứng âm thanh 8-bit tạo bằng Web Audio. AudioContext dùng chung với nhạc nền (src/audio/music.ts).
// Không dùng tiếng kêu từ game gốc.
import { save } from '../state/save';

let ctx: AudioContext | null = null;

/** AudioContext dùng chung cho hiệu ứng và nhạc nền; tạo lần đầu khi cần, đánh thức nếu đang ngủ. */
export function getAudioContext(): AudioContext | null {
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function audio(): AudioContext | null {
  if (save.muted) return null;
  return getAudioContext();
}

interface ToneOpts {
  type?: OscillatorType;
  vol?: number;
  slideTo?: number;
}

/** Một nốt: tần số (Hz), bắt đầu sau `at` giây, kéo dài `dur` giây. */
function tone(freq: number, at: number, dur: number, { type = 'square', vol = 0.06, slideTo }: ToneOpts = {}) {
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime + at;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

/** Tiếng xì (nhiễu trắng) cho cú ném. */
function noise(at: number, dur: number, vol = 0.05) {
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime + at;
  const len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const ch = buf.getChannelData(0);
  for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(800, t0);
  filter.frequency.exponentialRampToValueAtTime(3000, t0 + dur);
  const gain = ac.createGain();
  gain.gain.value = vol;
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start(t0);
}

const NOTE = (n: number) => 440 * 2 ** ((n - 69) / 12); // số MIDI -> Hz

export const sfx = {
  click() {
    tone(NOTE(84), 0, 0.04, { vol: 0.03 });
  },
  /** Vuốt đúng động tác nó thích. */
  like() {
    [72, 76, 79, 84].forEach((n, i) => tone(NOTE(n), i * 0.07, 0.12, { vol: 0.05 }));
  },
  /** Động tác bình thường. */
  neutral() {
    tone(NOTE(76), 0, 0.08, { type: 'triangle', vol: 0.08 });
    tone(NOTE(79), 0.08, 0.1, { type: 'triangle', vol: 0.08 });
  },
  /** Vuốt trúng động tác nó ghét. */
  hate() {
    tone(220, 0, 0.12, { type: 'sawtooth', vol: 0.05, slideTo: 150 });
    tone(180, 0.13, 0.18, { type: 'sawtooth', vol: 0.05, slideTo: 100 });
  },
  throw() {
    noise(0, 0.3);
    tone(300, 0, 0.3, { vol: 0.03, slideTo: 900 });
  },
  /** Bóng hút Pokémon vào. */
  capture() {
    tone(NOTE(84), 0, 0.25, { type: 'triangle', vol: 0.07, slideTo: NOTE(60) });
  },
  shake() {
    tone(160, 0, 0.05, { type: 'square', vol: 0.05 });
    tone(120, 0.06, 0.05, { type: 'square', vol: 0.04 });
  },
  caught() {
    const melody: [number, number, number][] = [
      [67, 0, 0.1], [72, 0.1, 0.1], [76, 0.2, 0.1], [79, 0.3, 0.25], [76, 0.55, 0.1], [79, 0.65, 0.4],
    ];
    for (const [n, at, d] of melody) tone(NOTE(n), at, d, { vol: 0.05 });
    tone(NOTE(55), 0.3, 0.75, { type: 'triangle', vol: 0.06 });
  },
  miss() {
    tone(NOTE(72), 0, 0.08, { vol: 0.05 });
    tone(NOTE(64), 0.09, 0.2, { vol: 0.05, slideTo: NOTE(55) });
  },
  flee() {
    [76, 72, 67, 60].forEach((n, i) => tone(NOTE(n), i * 0.09, 0.1, { type: 'triangle', vol: 0.07 }));
  },
  /** Tiến hóa: chuỗi nốt đi lên khi vòng sáng quay, rồi hợp âm sáng lúc đổi dạng (docs/TIEN-HOA.md). */
  evolve() {
    [60, 64, 67, 72, 64, 67, 72, 76, 67, 72, 76, 79].forEach((n, i) => tone(NOTE(n), 0.4 + i * 0.13, 0.1, { type: 'triangle', vol: 0.05 }));
    for (const n of [72, 76, 79, 84]) tone(NOTE(n), 2.15, 0.9, { vol: 0.035 });
  },
  takeBall() {
    tone(NOTE(79), 0, 0.06, { vol: 0.04 });
    tone(NOTE(86), 0.06, 0.1, { vol: 0.04 });
  },
};

export function setMuted(v: boolean) {
  save.setMuted(v);
  if (v && ctx) void ctx.suspend();
}
