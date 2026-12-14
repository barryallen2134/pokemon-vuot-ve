// Khai báo tối thiểu cho test đọc file bằng fs (dự án không cài @types/node). Chỉ dùng trong *.test.ts.
declare module 'node:fs' {
  export function readFileSync(path: string): Uint8Array;
}
