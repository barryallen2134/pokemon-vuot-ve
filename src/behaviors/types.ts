// Interface chung cho mọi cách di chuyển ngoài đồng cỏ. Mỗi cách là một file riêng trong src/behaviors/.
import type Phaser from 'phaser';
import type { Point } from '../config/meadowLayout';
import type { PokemonId } from '../config/pokemon';
import type { Actor } from '../sprites/actor';

/** Một con hoang dã trên đồng cỏ. */
export interface Wild {
  actor: Actor;
  /** Trạng thái tự do của từng cách di chuyển ('idle', 'hidden', 'sit'...). */
  state: string;
  /** Mốc thời gian (ms) cho lần đổi trạng thái tiếp theo. */
  next: number;
  /** Dữ liệu riêng của cách di chuyển. */
  mem: Record<string, number | undefined>;
}

/** Những gì cách di chuyển được hỏi từ màn Đồng cỏ. */
export interface MeadowWorld {
  readonly scene: Phaser.Scene;
  /** true nếu không được bước tới (x, y); có (fromX, fromY) thì cho phép bước thoát ra khỏi vật cản. */
  blocked(x: number, y: number, who: PokemonId, fromX?: number, fromY?: number): boolean;
  randomNear(a: Actor, minR: number, maxR: number): Point | null;
  randomFreeSpot(who: PokemonId): Point;
  /** Các con hoang dã khác đang có mặt và nhìn thấy được. */
  others(self: Wild): readonly Wild[];
  /** Vị trí chuột trong thế giới, null nếu chuột ngoài canvas hoặc đang kéo. */
  pointer(): Point | null;
  /** Con đang được rê chuột vào và từ lúc nào (ms). */
  hovered(): { wild: Wild | null; since: number };
  /** Bỏ trạng thái rê chuột (ví dụ Gengar vừa biến mất). */
  clearHover(): void;
  /** Bong bóng chữ nhỏ trên đầu ("?", "!"). */
  bubble(a: Actor, text: string): void;
}

export interface Behavior {
  /** Gọi một lần khi con vật xuất hiện, sau khi đặt ở chỗ xuất hiện. */
  init?(w: Wild, world: MeadowWorld): void;
  /** Gọi mỗi khung hình, sau actor.update(). */
  update(w: Wild, world: MeadowWorld, time: number, delta: number): void;
  /** Bấm được không. Mặc định là được. */
  pickable?(w: Wild): boolean;
  /** Người chơi vừa bấm chọn: dừng lại, trả về số ms chờ trước khi vào màn Làm quen. */
  onPicked?(w: Wild, world: MeadowWorld): number;
}

export const rand = (min: number, max: number) => min + Math.random() * (max - min);
export const pickOne = <T,>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)];
