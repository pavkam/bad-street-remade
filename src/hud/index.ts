import type { Surface } from '../rendering/index.js';
import type { Unit } from '../units/unit.js';

/** Number of digits on the stage clock. Street time limits must fit. */
export const CLOCK_DIGITS = 3;

/** Width shared by the stage card and the player panel. */
export const STAGE_DIGITS = 2;

/** The two player panels, from left to right. */
export type Side = 'first' | 'second';

/** Display updates from the game. A player update leaves omitted fields unchanged. */
export interface Hud {
  /** Paint the current pose. Repeated draws never advance the animation. */
  draw(surface: Surface): void;
  reset(): void;
  showTurn(player: Side, twoPlayers: boolean): void;
  showPlayer(
    player: Side | undefined,
    values: { score?: number; lives?: number | undefined; stage?: number },
  ): void;
  showLeader(leader: { name: string; score: number }): void;
  /** One running update advances the clock warning, blinking, panting and hit reactions. Pausing settles both faces. */
  showTime(seconds: number, mode?: 'running' | 'paused'): void;
  /** Snapshot both bars. A drop for the same fighter knocks out a tooth. Omit the opponent to hide its row. */
  showStamina(health: number | undefined, opponent?: Unit): void;
}
