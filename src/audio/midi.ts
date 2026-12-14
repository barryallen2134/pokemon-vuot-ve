// Đọc file MIDI (Standard MIDI File) thành danh sách nốt có thời gian tính bằng giây.
// Không dùng thư viện. Chỉ lấy note-on/note-off và nhịp độ; bỏ qua meta khác, sysex, control change, program change.

export interface SongNote {
  /** Lúc bắt đầu (giây). */
  time: number;
  /** Độ dài (giây). */
  dur: number;
  /** Số nốt MIDI (60 = Đô giữa). */
  midi: number;
  /** Vận tốc 0..1. */
  vel: number;
  /** Số thứ tự track trong file (track 0 thường chỉ có nhịp độ). */
  track: number;
}

export interface Song {
  /** Độ dài cả bài (giây), tính theo End of Track xa nhất, không theo nốt cuối. */
  duration: number;
  /** Các nốt, sắp theo time. */
  notes: SongNote[];
}

interface RawNote { startTick: number; endTick: number; midi: number; vel: number; track: number }

class Reader {
  pos = 0;
  constructor(private view: DataView, private end = view.byteLength) {}
  get done() { return this.pos >= this.end; }
  u8() {
    if (this.pos >= this.end) throw new Error('MIDI: hết dữ liệu giữa chừng');
    return this.view.getUint8(this.pos++);
  }
  u16() { const v = this.view.getUint16(this.pos); this.pos += 2; return v; }
  u32() { const v = this.view.getUint32(this.pos); this.pos += 4; return v; }
  str(n: number) { let s = ''; for (let i = 0; i < n; i++) s += String.fromCharCode(this.u8()); return s; }
  /** Số độ dài thay đổi (variable-length quantity). */
  vlq() {
    let v = 0;
    for (let i = 0; i < 4; i++) {
      const b = this.u8();
      v = (v << 7) | (b & 0x7f);
      if (!(b & 0x80)) return v;
    }
    return v;
  }
  skip(n: number) { this.pos += n; }
}

/** Số byte dữ liệu theo sau một byte trạng thái kênh (0x80..0xEF). */
const dataLen = (status: number) => ((status & 0xf0) === 0xc0 || (status & 0xf0) === 0xd0 ? 1 : 2);

export function parseMidi(buf: ArrayBuffer): Song {
  const view = new DataView(buf);
  const r = new Reader(view);
  if (r.str(4) !== 'MThd') throw new Error('MIDI: không phải file MIDI');
  const headLen = r.u32();
  const headStart = r.pos;
  r.u16(); // format: 0, 1 đều đọc như nhau (mọi track phát cùng lúc)
  const nTracks = r.u16();
  const division = r.u16();
  r.pos = headStart + headLen;

  const tempos: { tick: number; uspq: number }[] = [];
  const raw: RawNote[] = [];
  let endTick = 0;

  for (let t = 0; t < nTracks && !r.done; t++) {
    const id = r.str(4);
    const len = r.u32();
    const chunkEnd = r.pos + len;
    if (id !== 'MTrk') { r.pos = chunkEnd; t--; continue; } // chunk lạ thì bỏ qua
    const tr = new Reader(view, chunkEnd);
    tr.pos = r.pos;
    let tick = 0;
    let running = 0;
    /** Nốt đang vang, khóa = kênh * 128 + nốt; nhiều note-on chồng nhau thì tắt cái cũ nhất trước. */
    const open = new Map<number, RawNote[]>();

    const noteOff = (key: number) => {
      const q = open.get(key);
      const n = q?.shift();
      if (n) n.endTick = tick;
    };

    while (!tr.done) {
      tick += tr.vlq();
      let status = tr.u8();
      if (status === 0xff) {
        const type = tr.u8();
        const n = tr.vlq();
        if (type === 0x51 && n === 3) {
          tempos.push({ tick, uspq: (tr.u8() << 16) | (tr.u8() << 8) | tr.u8() });
        } else {
          tr.skip(n);
        }
        if (type === 0x2f) break; // End of Track
        continue;
      }
      if (status === 0xf0 || status === 0xf7) {
        tr.skip(tr.vlq());
        continue;
      }
      let d1: number;
      if (status < 0x80) {
        // Running status: byte vừa đọc là dữ liệu của lệnh trước
        if (!running) throw new Error('MIDI: running status không có lệnh trước');
        d1 = status;
        status = running;
      } else {
        running = status;
        d1 = tr.u8();
      }
      const d2 = dataLen(status) === 2 ? tr.u8() : 0;
      const kind = status & 0xf0;
      const key = (status & 0x0f) * 128 + d1;
      if (kind === 0x90 && d2 > 0) {
        const n: RawNote = { startTick: tick, endTick: -1, midi: d1, vel: d2 / 127, track: t };
        raw.push(n);
        const q = open.get(key);
        if (q) q.push(n);
        else open.set(key, [n]);
      } else if (kind === 0x80 || kind === 0x90) {
        noteOff(key); // note-off, hoặc note-on vận tốc 0
      }
      // Control change, program change, pitch bend...: đã đọc qua, bỏ qua
    }
    endTick = Math.max(endTick, tick);
    r.pos = chunkEnd;
  }

  // Nốt chưa tắt thì cho kết thúc ở cuối bài
  for (const n of raw) if (n.endTick < 0) n.endTick = endTick;

  const toSec = tickToSeconds(division, tempos);
  const notes = raw
    .map((n) => {
      const time = toSec(n.startTick);
      return { time, dur: Math.max(0, toSec(n.endTick) - time), midi: n.midi, vel: n.vel, track: n.track };
    })
    .sort((a, b) => a.time - b.time || a.track - b.track || a.midi - b.midi);
  return { duration: toSec(endTick), notes };
}

/** Đổi tick sang giây theo bảng nhịp độ (có thể đổi giữa bài). Mặc định 120 BPM. */
function tickToSeconds(division: number, tempos: { tick: number; uspq: number }[]) {
  if (division & 0x8000) {
    // SMPTE: -khung hình/giây ở byte cao, tick mỗi khung ở byte thấp
    const fps = 256 - (division >> 8);
    const perFrame = division & 0xff;
    return (tick: number) => tick / (fps * perFrame);
  }
  const map = [...tempos].sort((a, b) => a.tick - b.tick);
  if (!map.length || map[0].tick > 0) map.unshift({ tick: 0, uspq: 500_000 });
  // Giây tại đầu mỗi đoạn nhịp độ
  const startSec: number[] = [0];
  for (let i = 1; i < map.length; i++) {
    startSec[i] = startSec[i - 1] + ((map[i].tick - map[i - 1].tick) * map[i - 1].uspq) / 1e6 / division;
  }
  return (tick: number) => {
    let i = map.length - 1;
    while (i > 0 && map[i].tick > tick) i--;
    return startSec[i] + ((tick - map[i].tick) * map[i].uspq) / 1e6 / division;
  };
}
