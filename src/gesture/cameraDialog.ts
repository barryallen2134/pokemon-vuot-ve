// Hộp thoại của game hỏi trước khi trình duyệt hỏi quyền camera, và hướng dẫn khi camera bị chặn.
import { h, uiRoot } from '../ui/dom';

/** 'closed': hộp thoại bị đóng vì đổi màn, chưa tính là đã hỏi. */
export type CameraAnswer = boolean | null | 'closed';

let open: { el: HTMLElement; done: (v: CameraAnswer) => void } | null = null;

function show(box: HTMLElement, onEsc: () => void, focus: HTMLElement) {
  const backdrop = h('div', { class: 'modal-backdrop camera-dialog' }, box);
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return;
    e.preventDefault(); // màn chơi thấy defaultPrevented thì không xử lý Esc lần nữa
    onEsc();
  };
  window.addEventListener('keydown', onKey);
  uiRoot().append(backdrop);
  focus.focus();
  return () => {
    window.removeEventListener('keydown', onKey);
    backdrop.remove();
  };
}

/** true: bật camera. false: chơi bằng phím. null: đóng bằng Esc, lần sau mở game hỏi lại. */
export function askCameraDialog(): Promise<CameraAnswer> {
  closeCameraDialogs();
  return new Promise((resolve) => {
    let remove = () => {};
    const done = (v: CameraAnswer) => {
      remove();
      open = null;
      resolve(v);
    };
    const yes = h('button', { class: 'btn good', onclick: () => done(true) }, 'Bật camera');
    const box = h('div', { class: 'panel modal col', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'cam-q' },
      h('h2', { id: 'cam-q', style: { fontSize: '30px', color: 'var(--p-ui-border)' } }, 'Chơi bằng tay qua camera?'),
      h('p', {}, 'Game dùng camera để nhận động tác tay: gãi cằm, chọc má, ôm má, cụng tay.'),
      h('p', {}, 'Hình chỉ được xử lý ngay trên máy này. Game không lưu và không gửi hình đi đâu.'),
      h('p', { class: 'muted' }, 'Sau khi bấm Bật camera, trình duyệt sẽ hỏi quyền. Hãy chọn Cho phép.'),
      h('div', { class: 'row end' }, h('button', { class: 'btn ghost', onclick: () => done(false) }, 'Chơi bằng phím'), yes),
      h('div', { class: 'muted', style: { fontSize: '18px' } }, 'Đổi lại lúc nào cũng được: bấm ô camera trong khung Động tác.'));
    remove = show(box, () => done(null), yes);
    open = { el: box, done };
  });
}

/** Camera bị chặn: chỉ cách mở lại trong trình duyệt. */
export function showBlockedHelp() {
  closeCameraDialogs();
  let remove = () => {};
  const done = () => {
    remove();
    open = null;
  };
  const ok = h('button', { class: 'btn good', onclick: done }, 'Đã hiểu');
  const box = h('div', { class: 'panel modal col', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'cam-b' },
    h('h2', { id: 'cam-b', style: { fontSize: '30px', color: 'var(--p-ui-border)' } }, 'Trình duyệt đang chặn camera'),
    h('p', {}, 'Máy tính: bấm biểu tượng ổ khóa hoặc camera bên trái thanh địa chỉ, chọn Camera: Cho phép, rồi tải lại trang.'),
    h('p', {}, 'Điện thoại: mở cài đặt của trình duyệt, vào quyền của trang web này, bật Camera.'),
    h('p', { class: 'muted' }, 'Trong lúc đó bạn vẫn chơi được bằng phím 1–5 hoặc các nút.'),
    h('div', { class: 'row end' }, ok));
  remove = show(box, done, ok);
  open = { el: box, done: () => done() };
}

export function closeCameraDialogs() {
  open?.done('closed');
}
