// Tiện ích nhỏ để dựng giao diện HTML đặt trên canvas.
import type Phaser from 'phaser';

type Child = Node | string | number | null | undefined | false;
type Attrs = Record<string, unknown>;

/** Tạo phần tử HTML: h('button', { class: 'btn', onclick: fn }, 'Chữ'). */
export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Attrs = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = String(v);
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k.startsWith('on') && typeof v === 'function') {
      el.addEventListener(k.slice(2).toLowerCase(), v as EventListener);
    } else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, String(v));
  }
  for (const c of children) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : String(c));
  }
  return el;
}

export function uiRoot(): HTMLElement {
  return document.getElementById('ui')!;
}

/** Gắn một khối giao diện vào lớp #ui, tự gỡ khi scene tắt. */
export function mountUI<T extends HTMLElement>(scene: Phaser.Scene, el: T): T {
  uiRoot().append(el);
  scene.events.once('shutdown', () => el.remove());
  return el;
}

let toastTimer = 0;
/** Thông báo ngắn ở giữa phía trên màn hình. */
export function toast(message: string, ms = 3500) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = message;
  el.classList.add('show');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => el.classList.remove('show'), ms);
}

/** Hộp thoại xác nhận trong game (không dùng window.confirm). */
export function confirmDialog(message: string, okText = 'Đồng ý', cancelText = 'Thôi'): Promise<boolean> {
  return new Promise((resolve) => {
    const close = (v: boolean) => {
      backdrop.remove();
      window.removeEventListener('keydown', onKey);
      resolve(v);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close(false);
    };
    const ok = h('button', { class: 'btn danger', onclick: () => close(true) }, okText);
    const backdrop = h(
      'div',
      { class: 'modal-backdrop' },
      h(
        'div',
        { class: 'panel modal', role: 'dialog', 'aria-modal': 'true' },
        h('p', {}, message),
        h(
          'div',
          { class: 'row end' },
          h('button', { class: 'btn', onclick: () => close(false) }, cancelText),
          ok,
        ),
      ),
    );
    window.addEventListener('keydown', onKey);
    uiRoot().append(backdrop);
    ok.focus();
  });
}

/** Đường dẫn tới file trong public/, đúng cả khi deploy vào thư mục con. */
export function assetUrl(path: string): string {
  return import.meta.env.BASE_URL + path.replace(/^\/+/, '');
}
