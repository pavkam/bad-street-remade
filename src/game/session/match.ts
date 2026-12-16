import { PurseBonus } from '../actors/granny/purse-bonus.js';
import type { ScorePlayer } from '../audio/score-player.js';
import type { EntityPool } from '../entities/pool.js';
import type { GameInput } from '../input/controls.js';
import type { TextLayer } from '../rendering/renderer.js';
import type { HudShown } from '../ui/hud-shown.js';
import type { Street } from '../streets/street.js';
import { GameHud } from './hud.js';
import { HighScores } from './high-scores.js';
import { PlayerSession, type SessionMode } from './players.js';
import { PlayerScore } from './score.js';

/** What the session is built on: the entities, the streets, what the screen shows, the audio and the controls. */
interface MatchParts {
  readonly entities: EntityPool;
  readonly streets: readonly Street[];
  readonly hudShown: HudShown;
  readonly screenText: TextLayer;
  readonly audio: ScorePlayer;
  readonly input: GameInput;
}

/**
 * Who is playing and what the screen says about them: the players and their turn, the score, the
 * grannies' purse, the high-score table and the HUD. It hides the order they are built in: the purse
 * reads whose turn it is, and the HUD shows the table's leader.
 */
export class Match {
  readonly purse: PurseBonus = new PurseBonus(() => this.players.activePlayerOrdinal);
  readonly players: PlayerSession;
  readonly score: PlayerScore;
  readonly highScores: HighScores;
  readonly hud: GameHud;

  constructor(parts: MatchParts) {
    this.players = new PlayerSession({
      entities: parts.entities,
      streets: parts.streets,
    });
    this.score = new PlayerScore({ session: this.players, audio: parts.audio });
    this.highScores = new HighScores({
      session: this.players,
      input: parts.input,
      screenText: parts.screenText,
    });
    this.hud = new GameHud({
      session: this.players,
      entities: parts.entities,
      hudShown: parts.hudShown,
      screenText: parts.screenText,
      highScores: this.highScores,
    });
  }

  /** A game or the demo begins: the players, the grannies' purses, then the panels that show them. */
  startGame(mode: SessionMode): void {
    this.players.startGame(mode);
    this.purse.reset();
    this.hud.showNewGame();
  }
}
