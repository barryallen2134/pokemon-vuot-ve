// Tham số trên URL: ?lab=1 mở phòng thử sprite, ?debug=1 có sẵn cả 7 con ở nhà.
const q = new URLSearchParams(window.location.search);
const on = (name: string) => q.has(name) && q.get(name) !== '0' && q.get(name) !== 'false';

export const params = {
  lab: on('lab'),
  debug: on('debug'),
};
