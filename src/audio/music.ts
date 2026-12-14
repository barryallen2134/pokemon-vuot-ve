// Nhạc nền: phát file MIDI bằng Web Audio, tiếng 8-bit tự tạo (docs/POKEPAT-NHAC.md mục 3).
// Lên lịch trước từng đoạn ngắn, không xếp cả bài một lúc. Thiếu file hoặc lỗi thì im lặng, game vẫn chạy.
import { MUSIC } from '../config/audio';
import { assetUrl } from '../ui/dom';
import { parseMidi, type Song, type SongNote } from './midi';
import { getAudioContext } from './sfx';

/** Nốt kèm thời điểm thật trên trục thời gian chạy liên tục (đã cộng số vòng × duration). */
export interface TimedNote extends SongNote {
  at: number;
}

/**
 * Các nốt bắt đầu trong [from, to), coi như bài lặp mãi: qua duration thì quay về đầu bài.
 * Hàm thuần, để test.
 */
export function notesInWindow(song: Song, from: number, to: number): TimedNote[] {
  const out: TimedNote[] = [];
  const d = song.duration;
  if (!(d > 0) || !(to > from)) return out;
  for (let loop = Math.floor(from / d); loop * d < to; loop++) {
    const offset = loop * d;
    for (const n of song.notes) {
      const at = n.time + offset;
      if (at >= to) break; // notes đã sắp theo time
      if (at >= from) out.push({ ...n, at });
    }
  }
  return out;
}

/** Cứ bao lâu xếp lịch một lần, và xếp trước bao xa (giây). */
const TICK_MS = 100;
const LOOKAHEAD = 0.6;
/** Ba giai đoạn của mỗi nốt: lên, xuống còn SUSTAIN, tắt dần (giây). */
const ATTACK = 0.005;
const DECAY = 0.03;
const SUSTAIN = 0.6;
const RELEASE = 0.04;

let song: Song | null = null;
let loading: Promise<Song | null> | null = null;
let warned = false;

let playing = false;
let level: number = MUSIC.volume;
let gain: GainNode | null = null;
let timer: number | undefined;
let haltTimer: number | undefined;
/** Giờ của AudioContext ứng với vị trí 0 của bài; vị trí đã xếp lịch tới; vị trí lúc dừng. */
let startAt = 0;
let scheduledUntil = 0;
let resumePos = 0;
const live = new Set<OscillatorNode>();

const NOTE_HZ = (n: number) => 440 * 2 ** ((n - 69) / 12);

function load(): Promise<Song | null> {
  loading ??= fetch(assetUrl(MUSIC.file))
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.arrayBuffer();
    })
    .then((buf) => (song = parseMidi(buf)))
    .catch((err) => {
      if (!warned) console.warn(`Không phát được nhạc nền (${MUSIC.file}), game vẫn chạy không nhạc.`, err);
      warned = true;
      return null;
    });
  return loading;
}

function voiceOf(n: SongNote) {
  if (n.track === 1) return n.midi >= MUSIC.melodySplit ? MUSIC.voices.melody : MUSIC.voices.bass;
  return MUSIC.voices.pad;
}

function playNote(ac: AudioContext, out: GainNode, n: TimedNote) {
  const v = voiceOf(n);
  const t0 = startAt + n.at;
  // Dùng đúng âm lượng gốc của bè (mục 3). Không nhân vận tốc: file này ghi vận tốc gần như đều (0,4–0,63),
  // nhân vào chỉ làm nhạc nhỏ đi một nửa.
  // MUSIC.volume nhân vào qua musicGain chung (level), không nhân thêm ở đây.
  const peak = v.vol;
  const end = t0 + Math.max(n.dur, ATTACK + 0.01);
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = v.wave;
  osc.frequency.setValueAtTime(NOTE_HZ(n.midi), t0);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(peak, t0 + ATTACK);
  g.gain.linearRampToValueAtTime(peak * SUSTAIN, Math.min(end, t0 + ATTACK + DECAY));
  g.gain.setValueAtTime(peak * SUSTAIN, end);
  g.gain.linearRampToValueAtTime(0, end + RELEASE);
  osc.connect(g).connect(out);
  osc.start(t0);
  osc.stop(end + RELEASE + 0.01);
  live.add(osc);
  osc.onended = () => {
    live.delete(osc);
    g.disconnect();
  };
}

function tick() {
  const ac = getAudioContext();
  if (!ac || !song || !gain) return;
  const pos = ac.currentTime - startAt;
  // Hẹn giờ bị trễ (tab ẩn, khung hình nặng) thì bỏ các nốt đã lỡ, không phát dồn một lúc
  const from = Math.max(scheduledUntil, pos);
  const to = pos + LOOKAHEAD;
  for (const n of notesInWindow(song, from, to)) playNote(ac, gain, n);
  scheduledUntil = to;
}

function rampGain(to: number, sec: number) {
  const ac = getAudioContext();
  if (!ac || !gain) return;
  const now = ac.currentTime;
  gain.gain.cancelScheduledValues(now);
  gain.gain.setValueAtTime(gain.gain.value, now);
  gain.gain.linearRampToValueAtTime(to, now + sec);
}

async function begin() {
  const s = await load();
  if (!s || !playing || timer !== undefined) return;
  const ac = getAudioContext();
  if (!ac) return;
  if (!gain) {
    gain = ac.createGain();
    gain.gain.value = 0;
    gain.connect(ac.destination);
  }
  startAt = ac.currentTime + 0.05 - resumePos;
  scheduledUntil = resumePos;
  rampGain(level, MUSIC.fadeSec);
  tick();
  timer = window.setInterval(tick, TICK_MS);
}

/** Ngừng hẳn: dừng xếp lịch, tắt các nốt đã xếp sẵn, nhớ vị trí để lần sau phát tiếp. */
function halt() {
  haltTimer = undefined;
  if (timer !== undefined) window.clearInterval(timer);
  timer = undefined;
  const ac = getAudioContext();
  if (ac && song) resumePos = (ac.currentTime - startAt) % song.duration;
  for (const osc of live) {
    try {
      osc.stop();
    } catch {
      // đã dừng rồi
    }
  }
  live.clear();
}

export const music = {
  /** Phát (hoặc phát tiếp). Gọi sau một lần bấm của người chơi vì trình duyệt chặn tự phát. */
  start() {
    if (!MUSIC.enabled || playing) return;
    playing = true;
    if (haltTimer !== undefined) {
      // Đang mờ dần thì to lại, xếp lịch vẫn chạy
      window.clearTimeout(haltTimer);
      haltTimer = undefined;
      rampGain(level, MUSIC.fadeSec);
      return;
    }
    void begin();
  },
  /** Mờ dần trong fadeSec rồi ngừng xếp lịch. */
  stop() {
    if (!playing) return;
    playing = false;
    if (timer === undefined) return; // chưa kịp phát (đang tải)
    rampGain(0, MUSIC.fadeSec);
    haltTimer = window.setTimeout(halt, MUSIC.fadeSec * 1000);
  },
  /** Đổi âm lượng nhạc (MUSIC.volume là bình thường), mượt trong 0,3 giây. */
  setVolume(v: number) {
    level = v;
    if (playing && timer !== undefined) rampGain(level, 0.3);
  },
  get playing() {
    return playing;
  },
};
