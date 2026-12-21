import type { Surface } from '../rendering/index.js';
import type { Unit } from '../units/unit.js';

/** Number of digits on the stage clock. Street time limits must fit. */
export const CLOCK_DIGITS = 3;

/** Width shared by the stage card and the player panel. */
export const STAGE_DIGITS = 2;

/**
 * Display updates from the game. The player's panel is on the left and the leading score on the
 * right. A player update leaves omitted fields unchanged.
 */
export interface Hud {
  /** Paint the current pose. Repeated draws never advance the animation. */
  draw(surface: Surface): void;
  reset(): void;
  /** Head the player's panel for play and settle both faces. */
  showPlayerLabel(): void;
  showPlayer(values: { score?: number; lives?: number; stage?: number }): void;
  showLeader(leader: { name: string; score: number }): void;
  /** One running update advances the clock warning, blinking, panting and hit reactions. Pausing settles both faces. */
  showTime(seconds: number, mode?: 'running' | 'paused'): void;
  /** Snapshot both bars. A drop for the same fighter knocks out a tooth. Omit the opponent to hide its row. */
  showStamina(health: number | undefined, opponent?: Unit): void;
}
