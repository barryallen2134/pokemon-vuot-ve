// Người dùng bật "giảm chuyển động" trong hệ điều hành thì tắt zoom camera và lệch nền theo chuột.
export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}
