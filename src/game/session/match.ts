import { PurseBonus } from '../actors/granny/purse-bonus.js';
import type { ScorePlayer } from '../audio/score-player.js';
import type { EntityPool } from '../entities/pool.js';
import type { GameInput } from '../input/controls.js';
import type { SceneRenderer } from '../rendering/scene/renderer.js';
import type { InvalidateTiles } from '../rendering/tiles.js';
import type { StreetRegistry } from '../streets/registry.js';
import { ScreenLabels } from '../ui/screen-labels.js';
import { GameHud } from './hud.js';
import { HighScores } from './high-scores.js';
import { PlayerSession } from './players.js';
import { PlayerScore } from './score.js';

/** What the session is built on: the entities, the streets, the renderer's tile planes, the audio and the controls. */
export interface MatchParts {
  readonly entities: EntityPool;
  readonly streets: StreetRegistry;
  readonly renderer: SceneRenderer;
  readonly audio: ScorePlayer;
  readonly input: GameInput;
  /** Marks tiles for redraw at the next scene frame (see `GameComponents.invalidateTiles`). */
  readonly invalidateTiles: InvalidateTiles;
}

/**
 * Who is playing and what the screen says about them: the players and their turn, the score, the
 * grannies' purse, the high-score table, the HUD and the labels the table and the HUD both draw. It
 * hides the order they are built in: the purse reads whose turn it is, the
 * HUD shows the table's leader, and the labels are what the HUD and the table share.
 */
export class Match {
  readonly labels = new ScreenLabels();
  readonly purse: PurseBonus = new PurseBonus(() => this.players.activePlayerOrdinal);
  readonly players: PlayerSession;
  readonly score: PlayerScore;
  readonly highScores: HighScores;
  readonly hud: GameHud;

  constructor(parts: MatchParts) {
    this.players = new PlayerSession({
      entities: parts.entities,
      streets: parts.streets,
      renderer: parts.renderer,
    });
    this.score = new PlayerScore({ session: this.players, audio: parts.audio });
    this.highScores = new HighScores({
      session: this.players,
      input: parts.input,
      renderer: parts.renderer,
      invalidateTiles: parts.invalidateTiles,
      labels: this.labels,
    });
    this.hud = new GameHud({
      purse: this.purse,
      session: this.players,
      entities: parts.entities,
      renderer: parts.renderer,
      invalidateTiles: parts.invalidateTiles,
      highScores: this.highScores,
      labels: this.labels,
    });
  }

  /**
   * A new session starts with a blank opponent panel. The players need no reset: the controller
   * resets once, on the state it has just built, so they hold their first values already (no player,
   * no score, no progress, no demo bookkeeping; `tests/session-carryover.test.mjs` plays the later
   * games).
   */
  resetForNewSession(): void {
    this.hud.resetForNewSession();
  }
}
