// Nhạc nền (docs/POKEPAT-NHAC.md mục 3). File MIDI phát bằng Web Audio trong src/audio/music.ts.
// Muốn tắt hẳn nhạc nền (ví dụ trước khi công khai) thì đặt enabled: false, hoặc xóa file nhạc.
export const MUSIC = {
  enabled: true,
  file: 'audio/littleroot-town.mid',
  /** Trang web đã tải file MIDI, hiện trong màn Credits. Nhóm điền vào; để trống thì Credits ghi "<nguồn tải file>". */
  sourceUrl: '',
  volume: 1,            // nhân với âm lượng từng bè
  encounterVolume: 0.5, // ở màn Làm quen
  fadeSec: 0.4,
  voices: {
    melody: { wave: 'square', vol: 0.022 },
    bass: { wave: 'triangle', vol: 0.05 },
    pad: { wave: 'triangle', vol: 0.03 },
  },
  melodySplit: 60,      // track 1: từ nốt này trở lên là giai điệu
} as const;
