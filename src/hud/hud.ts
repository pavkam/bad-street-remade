// The status panel at the top of the screen: its parts (the player panels, the leader's line, the
// clock and the stamina gauges), the updates that span them, and their drawing.
import type { PlayerName, Session } from '../session/index.js';
import type { Slots } from '../streets/playfield/slots.js';
import type { HighScoreTable } from '../lobby/high-score-table.js';
import { SCREEN_COLOURS } from '../rendering/colour.js';
import type { Layer, Surface } from '../rendering/index.js';
import { HudClock } from './clock.js';
import { Leader } from './leader.js';
import { PANEL } from './layout.js';
import { type PanelLook, PanelPainter } from './panel-painter.js';
import { PANEL_NAMES, PlayerPanel } from './player-panel.js';
import { StaminaGauges } from './stamina-gauges.js';

/** What the HUD needs of the game: the players, the slots and the high scores. */
interface HudContext {
  readonly session: Pick<
    Session,
    'isDemo' | 'active' | 'alternate' | 'turn' | 'isTwoPlayerGame' | 'secondsRemaining'
  >;
  readonly slots: Pick<Slots, 'at' | 'player' | 'enemies'>;
  readonly highScores: Pick<HighScoreTable, 'leader'>;
}

/**
 * What the status panel shows, and when that changes. Each part holds its own values
 * and draws itself from them, not from the players: a score appears when it is shown, not when it is
 * counted.
 */
export class Hud implements Layer {
  readonly clock: HudClock;
  readonly gauges: StaminaGauges;
  readonly leader: Leader;
  readonly panels: Readonly<Record<PlayerName, PlayerPanel>>;

  /**
   * The stage number and whose panel carries it; the other player's panel is blank. Undefined while none
   * is shown (the panel was just built, or the demo plays, which draws none).
   */
  stageNumber: { player: PlayerName | undefined; number: number } | undefined = undefined;

  constructor(
    private readonly game: HudContext,
    private readonly look: PanelLook,
  ) {
    const stageOf = (name: PlayerName): (() => number | undefined) => {
      return () => (this.stageNumber?.player === name ? this.stageNumber.number : undefined);
    };

    this.leader = new Leader();
    this.panels = {
      first: new PlayerPanel('first', stageOf('first')),
      second: new PlayerPanel('second', stageOf('second')),
    };
    this.clock = new HudClock(game);
    this.gauges = new StaminaGauges(game.slots);
  }

  draw(surface: Surface): void {
    const painter = new PanelPainter(surface, this.look);

    surface.fill(SCREEN_COLOURS.ground, PANEL);

    // A later part covers an earlier one: the leader's initials the second turn label, the gauges the
    // second lives bar.
    for (const part of [
      this.panels.first,
      this.panels.second,
      this.leader,
      this.clock,
      this.gauges,
    ]) {
      part.paint(painter);
    }
  }

  /** The status panel is rebuilt: its words are on it, the clock is blank and lit. */
  reset(): void {
    this.gauges.reset();

    for (const name of PANEL_NAMES) {
      this.panels[name].clear();
    }

    this.leader.hide();
    this.clock.reset();
    this.stageNumber = undefined;
  }

  /** A turn label goes on or off; on the second panel it takes the leader's initials' place. */
  private showTurnLabel(panel: PlayerName, on: boolean): void {
    this.panels[panel].turnLabel = on;

    if (panel === 'second') {
      this.leader.hide();
    }
  }

  showActivePlayerScore(): void {
    const panel = this.game.session.turn;

    if (panel) {
      this.panels[panel].score = this.game.session.active.score;
    }
  }

  showPlayerTurnLabel(): void {
    if (this.game.session.isDemo) {
      return;
    }

    const panel = this.game.session.turn;

    // A game has set the first player's turn before any stage shows a label.
    if (panel === undefined) {
      return;
    }

    this.showTurnLabel(panel, true);

    if (this.game.session.isTwoPlayerGame) {
      this.showTurnLabel(panel === 'first' ? 'second' : 'first', false);
    }
  }

  /** The stage card's number, in the panel of the player whose turn it is. */
  showStageNumber(): void {
    const { turn, active } = this.game.session;

    this.stageNumber = { player: turn, number: active.stageNumber };
  }

  showActivePlayerLives(): void {
    const panel = this.game.session.turn;

    if (panel) {
      this.panels[panel].lives = this.game.session.active.lives;
    }
  }

  /** With one player, the leader's score and initials take the second panel. */
  showHighScoreLeader(): void {
    const { leader } = this.game.highScores;

    this.panels.second.score = leader.score;
    // The leader's initials stand where the second player's turn label does, and cover it.
    this.panels.second.turnLabel = false;
    this.leader.show(leader);
  }

  /**
   * Shows what the session of a new game holds: both players' lives, the
   * clock, the stamina frame, the high-score leader and the scores. The demo shows none of it.
   */
  showNewGame(): void {
    const { session } = this.game;

    if (session.isDemo) {
      return;
    }

    // A single-player game has no second panel's lives bar.
    this.panels.second.lives = session.isTwoPlayerGame ? session.alternate.lives : undefined;
    this.panels.first.lives = session.active.lives;
    this.clock.show();
    this.gauges.startGame();

    if (session.isTwoPlayerGame) {
      this.panels.second.score = session.alternate.score;
    } else {
      this.showHighScoreLeader();
    }

    this.panels.first.score = session.active.score;
  }
}
