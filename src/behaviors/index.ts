// Bảng tra: mỗi cách di chuyển (cột meadow trong src/config/pokemon.ts) là một hàm riêng.
import type { MeadowBehavior } from '../config/pokemon';
import type { Behavior } from './types';
import { bounce } from './bounce';
import { dash } from './dash';
import { fly } from './fly';
import { follow } from './follow';
import { hide } from './hide';
import { patrol } from './patrol';
import { phase } from './phase';
import { pond } from './pond';
import { shy } from './shy';
import { sleep } from './sleep';
import { slow } from './slow';
import { sparkle } from './sparkle';
import { strut } from './strut';
import { sunbathe } from './sunbathe';

export const BEHAVIORS: Record<MeadowBehavior, Behavior> = {
  hide, slow, bounce, dash, patrol, sleep, phase,
  sunbathe, pond, follow, strut, sparkle, shy, fly,
};

export { wander } from './wander';
export type { Behavior, MeadowWorld, Wild } from './types';
