import { describe, expect, it } from 'vitest';
import { planCamera } from './cameraConsent';

const base = { hasModel: true, secure: true, permission: 'prompt', choice: null } as const;

describe('planCamera', () => {
  it('lần đầu: game hỏi trước, chưa bật camera', () => {
    expect(planCamera(base)).toBe('ask');
    expect(planCamera({ ...base, permission: 'unknown' })).toBe('ask');
  });

  it('đã cho phép hoặc đã chọn bật thì bật luôn, không hỏi lại', () => {
    expect(planCamera({ ...base, permission: 'granted' })).toBe('start');
    expect(planCamera({ ...base, choice: 'on' })).toBe('start');
  });

  it('đã chọn chơi bằng phím thì không hỏi nữa', () => {
    expect(planCamera({ ...base, choice: 'off' })).toBe('keyboard');
    expect(planCamera({ ...base, choice: 'off', permission: 'granted' })).toBe('keyboard');
  });

  it('trình duyệt chặn camera thì báo cách mở lại', () => {
    expect(planCamera({ ...base, permission: 'denied', choice: 'on' })).toBe('blocked');
  });

  it('chưa có model hoặc trang không an toàn', () => {
    expect(planCamera({ ...base, hasModel: false })).toBe('none');
    expect(planCamera({ ...base, secure: false })).toBe('insecure');
  });
});
