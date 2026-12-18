import type { Surface } from '../rendering/index.js';
import type { Unit } from '../units/unit.js';

/** Percentage of screen height reserved above the street, including the spacer. */
export const HUD_HEIGHT = 16;

/** Number of digits on the stage clock. Street time limits must fit. */
export const CLOCK_DIGITS = 3;

/** Width shared by the stage card and the player panel. */
export const STAGE_DIGITS = 2;

/** The two player panels, from left to right. */
export type Side = 'first' | 'second';

/** Display updates from the game. A player update leaves omitted fields unchanged. */
export interface Hud {
  draw(surface: Surface): void;
  reset(): void;
  showTurn(player: Side, twoPlayers: boolean): void;
  showPlayer(
    player: Side | undefined,
    values: { score?: number; lives?: number | undefined; stage?: number },
  ): void;
  showLeader(leader: { name: string; score: number }): void;
  /** Supply one running update per play frame. A paused clock stays lit. */
  showTime(seconds: number, mode?: 'running' | 'paused'): void;
  /** Snapshot both bars now. Omit the opponent to hide its row. */
  showStamina(health: number | undefined, opponent?: Unit): void;
}
