// The status panel at the top of the screen: where its readouts sit, what it shows and when that
// changes (GameHud), and how it is drawn (StatusPanel).
import type { PlayerName, PlayerSession } from '../player-state.js';
import { ActorSize, isSize } from '../actors/actor-size.js';
import { along, type Font, numberText, type TextPlace } from '../rendering/font.js';
import type { Slot, Slots } from '../actors/slots.js';
import type { HighScoreTable } from '../lobby/high-scores.js';
import {
  copyPicture,
  fillLines,
  GLYPH_SIZE,
  SCREEN_COLOURS,
  TEXT_GRID,
} from '../rendering/drawing.js';
import type { GameArtwork, Layer } from '../rendering/renderer.js';
import type { Bitmap } from '../rendering/drawing.js';

/** The clock flashes below this many seconds. */
const LOW_TIME_SECONDS = 10;
/** The clock flashes once every this many frames. */
const LOW_TIME_FLASH_FRAMES = 3;
/** The opponent panel waits this many frames before it looks for another opponent. */
const OPPONENT_SEARCH_DELAY_FRAMES = 9;

// The status panel has three rows: the timer and its labels in the middle of the screen, a player's
// panel at each side. Rows: 0 is the turn marker and the clock, 1 the score and the stamina bars,
// 2 the lives.
export const PANEL_ROWS = 3;
/** Below them is one empty row; the street begins under it, this many picture lines from the top. */
export const PANEL_HEIGHT = (PANEL_ROWS + 1) * GLYPH_SIZE;
const TURN_ROW = 0;
const SCORE_ROW = 1;
const LIVES_ROW = 2;

/** The stage counter shows this many digits, so the count wraps back to zero after 99. */
export const STAGE_NUMBER_CELLS = 2;

/** A player's panel is this many cells wide; the first player's is at the left edge, the second's at the right. */
const PLAYER_PANEL_WIDTH = 11;
/** Where, within a player's panel, each readout starts. */
const PANEL_OFFSETS = { turn: 3, score: 1, stageOnes: 9, livesRight: 7 } as const;

/** The places of one player's panel, given the column it starts at. */
function playerPanelAt(firstColumn: number): Record<keyof typeof PANEL_OFFSETS, TextPlace> {
  return {
    turn: { column: firstColumn + PANEL_OFFSETS.turn, row: TURN_ROW },
    score: { column: firstColumn + PANEL_OFFSETS.score, row: SCORE_ROW },
    stageOnes: { column: firstColumn + PANEL_OFFSETS.stageOnes, row: SCORE_ROW },
    livesRight: { column: firstColumn + PANEL_OFFSETS.livesRight, row: LIVES_ROW },
  };
}

/** The two player panels by name: the first player's at the left edge, the second's at the right. */
export const PANELS: Readonly<Record<PlayerName, ReturnType<typeof playerPanelAt>>> = {
  first: playerPanelAt(0),
  second: playerPanelAt(TEXT_GRID.columns - PLAYER_PANEL_WIDTH),
};
export const PANEL_NAMES: readonly PlayerName[] = ['first', 'second'];

/** The clock and the stamina bars share a column, centred on the screen (a half cell rounds right). */
const CLOCK_DIGITS = 3;
const GAUGE_COLUMN = Math.ceil((TEXT_GRID.columns - CLOCK_DIGITS) / 2);

/** The labels of the gauges end one cell before them. */
function labelBeforeGauge(text: string, row: number): { at: TextPlace; text: string } {
  return { at: { column: GAUGE_COLUMN - 1 - text.length, row }, text };
}

const STAMINA_SEGMENTS = 10;
const CLOCK_ROW = 0;
const PLAYER_STAMINA_ROW = 1;
const OPPONENT_STAMINA_ROW = 2;

// Positions are glyph cells; the rules above place everything the two panels and the gauges share.
export const hudLayout = {
  labels: [labelBeforeGauge('TIME', CLOCK_ROW), labelBeforeGauge('PLAYER', SCORE_ROW)],
  timer: {
    at: { column: GAUGE_COLUMN, row: CLOCK_ROW },
    digits: CLOCK_DIGITS,
  },
  stamina: {
    player: { column: GAUGE_COLUMN, row: PLAYER_STAMINA_ROW },
    opponent: { column: GAUGE_COLUMN, row: OPPONENT_STAMINA_ROW },
    segments: STAMINA_SEGMENTS,
  },
  opponentLabel: labelBeforeGauge('ENEMY', OPPONENT_STAMINA_ROW).at,
} as const;

/** What the HUD needs of the game: the players, the slots and the high scores. */
interface GameHudContext {
  readonly session: Pick<
    PlayerSession,
    'isDemo' | 'active' | 'alternate' | 'turn' | 'isTwoPlayerGame' | 'clock'
  >;
  readonly slots: Pick<Slots, 'at' | 'player' | 'enemies'>;
  readonly highScores: Pick<HighScoreTable, 'leader'>;
}

/** What one player's panel shows: its turn label, its score and its lives bar (undefined while not drawn). */
interface PanelShown {
  turnLabel: boolean;
  score: number | undefined;
  lives: number | undefined;
}

const blankPanel = (): PanelShown => ({ turnLabel: false, score: undefined, lives: undefined });

/**
 * What the status panel shows, and when that changes: scores, lives, the clock, the stamina gauges and
 * the high-score leader. The panel is drawn from these values (`StatusPanel`), not from the players: a
 * score appears when it is shown, not when it is counted.
 */
export class GameHud {
  /** The seconds on the clock's digits; undefined while the digits are blank (before the first write). */
  clockSeconds: number | undefined = undefined;
  /** Whether the clock's digits are dark, drawn in the background colour (the low-time warning alternates it). */
  clockDark = false;

  /**
   * Rule clock-waits-for-street. A stage starts the clock at its full time while the street scrolls
   * in, and the picture keeps showing what the clock showed until the street has scrolled in: at the
   * first start 0, after a cleared stage the seconds that were left, after a lost life or at a
   * checkpoint start the seconds on the clock when the life was lost; the new time appears when the
   * entry ends. The reading held for that time; undefined when the picture follows the clock.
   */
  private entryReading: { seconds: number | undefined; dark: boolean } | undefined = undefined;

  /**
   * The stage number and whose panel carries it; the other player's panel is blank. Undefined while none
   * is shown (the panel was just built, or the demo plays, which draws none).
   */
  stageNumber: { player: PlayerName | undefined; number: number } | undefined = undefined;

  /** Whether the panel's fixed words (TIME, PLAYER) are on it: from the panel's first build. */
  labelsBuilt = false;
  /** The stamina the player's gauge shows (segments filled); undefined while no gauge is shown. */
  playerGauge: number | undefined = undefined;
  /** The stamina the opponent's gauge shows, and with it the label before it; undefined while neither is shown. */
  opponentGauge: number | undefined = undefined;

  /** What each player's panel shows (a score appears when it is drawn, not when it is counted). */
  panels: Record<PlayerName, PanelShown> = { first: blankPanel(), second: blankPanel() };
  /** The leader's initials as the panel shows them; undefined while the leader's line is not drawn. */
  leaderName: string | undefined = undefined;
  /** The initials the leader's line gets; "TOP" until a score is on the table. */
  private leaderInitials = 'TOP';
  /** Updates to pass before the low-time clock flashes again; it flashes when this is zero. */
  warningCountdown = 0;
  /**
   * Updates to pass before the panel looks for an opponent again; zero looks, and only a find reloads it.
   * It keeps its count while an actor is followed, so a search after losing one still waits it out.
   */
  opponentCountdown = 0;
  /** The actor the opponent panel follows; undefined while nobody is tracked. */
  opponent: Slot | undefined;
  constructor(private readonly game: GameHudContext) {
    // A new game tracks the first slot, whether or not an actor lives there.
    this.opponent = game.slots.at(0);
  }

  /** The status panel is rebuilt: its words are on it, the clock is blank and lit. */
  reset(): void {
    this.labelsBuilt = true;
    this.playerGauge = undefined;
    this.opponentGauge = undefined;
    this.panels = { first: blankPanel(), second: blankPanel() };
    this.leaderName = undefined;
    this.clockSeconds = undefined;
    this.clockDark = false;
    this.entryReading = undefined;
    this.stageNumber = undefined;
  }

  /** A stage entry begins: the picture keeps the clock's reading as it stands now until the street is in. */
  holdClock(): void {
    this.entryReading = { seconds: this.clockSeconds, dark: this.clockDark };
  }

  /** The street has scrolled in: the picture follows the clock again. */
  releaseClock(): void {
    this.entryReading = undefined;
  }

  /** The clock as the picture shows it: its reading, held while the street scrolls in. */
  clockReading(): { seconds: number | undefined; dark: boolean } {
    return this.entryReading ?? { seconds: this.clockSeconds, dark: this.clockDark };
  }

  /** The clock's digits as the picture shows them now: blank before the first write. */
  clockText(): string {
    const { seconds } = this.clockReading();

    return seconds === undefined
      ? ' '.repeat(hudLayout.timer.digits)
      : numberText(seconds, hudLayout.timer.digits);
  }

  private showScore(panel: PlayerName, score: number): void {
    this.panels[panel].score = score;
  }

  /** A turn label goes on or off; on the second panel it takes the leader's initials' place. */
  private showTurnLabel(panel: PlayerName, on: boolean): void {
    this.panels[panel].turnLabel = on;

    if (panel === 'second') {
      this.leaderName = undefined;
    }
  }

  showActivePlayerScore(): void {
    const panel = this.game.session.turn;

    if (panel) {
      this.showScore(panel, this.game.session.active.score);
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

  showClock(): void {
    this.clockSeconds = this.game.session.clock.secondsRemaining;
  }

  /** The clock's digits are lit again, and the warning flashes at once. */
  resetClockFlash(): void {
    this.clockDark = false;
    this.warningCountdown = 0;
  }

  blinkLowTimeWarning(): void {
    if (this.game.session.isDemo || this.game.session.clock.secondsRemaining >= LOW_TIME_SECONDS) {
      return;
    }

    if (this.warningCountdown > 0) {
      this.warningCountdown--;

      return;
    }

    this.warningCountdown = LOW_TIME_FLASH_FRAMES - 1;
    this.clockDark = !this.clockDark;
  }

  showActivePlayerLives(): void {
    const panel = this.game.session.turn;

    if (panel) {
      this.showLives(panel, this.game.session.active.lives);
    }
  }

  private showLives(panel: PlayerName, lives: number): void {
    this.panels[panel].lives = lives;
  }

  /** The player's gauge shows the stamina, up to a full gauge; a gauge that is not shown stays so. */
  showPlayerStamina(): void {
    if (this.playerGauge !== undefined) {
      this.playerGauge = Math.min(this.game.slots.player.health, hudLayout.stamina.segments);
    }
  }

  private clearOpponentStaminaPanel(): void {
    this.opponentGauge = undefined;
    this.opponent = undefined;
  }

  /** The tracked opponent, or undefined when nobody is tracked or the actor is gone. */
  private liveOpponent(): Slot | undefined {
    return this.opponent?.role === undefined ? undefined : this.opponent;
  }

  /** Every few updates, pick the highest-numbered live fighter (not a prop or band) as the opponent. */
  private searchForOpponent(): void {
    const countdown = this.opponentCountdown;

    if (countdown !== 0) {
      this.opponentCountdown = countdown - 1;

      return;
    }

    for (const slot of this.game.slots.enemies()) {
      if (isSize(slot.standing, ActorSize.Prop, ActorSize.Wide, ActorSize.Bubble)) {
        continue;
      }

      this.opponent = slot;
      this.opponentCountdown = OPPONENT_SEARCH_DELAY_FRAMES;
      break;
    }
  }

  updateOpponentStaminaPanel(): void {
    if (this.opponent === undefined) {
      this.searchForOpponent();
    }

    const opponent = this.liveOpponent();

    if (opponent === undefined) {
      this.clearOpponentStaminaPanel();

      return;
    }

    // The gauge appears, with its label, when an actor is followed.
    this.opponentGauge = Math.min(opponent.health, hudLayout.stamina.segments);
  }

  showHighScoreLeader(): void {
    if (this.game.session.isTwoPlayerGame) {
      return;
    }

    const leader = this.game.highScores.leader;

    this.showScore('second', leader.score);

    if (leader.score !== 0) {
      this.leaderInitials = leader.name;
    }

    // The leader's initials stand where the second player's turn label does, and cover it.
    this.panels.second.turnLabel = false;
    this.leaderName = this.leaderInitials;
  }

  /**
   * Shows what the session says of a new game (`PlayerSession.startGame`): both players' lives, the
   * clock, the stamina frame, the high-score leader and the scores. The demo shows none of it.
   */
  showNewGame(): void {
    const { session } = this.game;

    if (session.isDemo) {
      return;
    }

    // A single-player game has no second panel's lives bar.
    this.panels.second.lives = session.isTwoPlayerGame ? session.alternate.lives : undefined;
    this.showLives('first', session.active.lives);
    this.showClock();
    this.playerGauge = hudLayout.stamina.segments;
    this.clearOpponentStaminaPanel();
    this.showHighScoreLeader();

    if (session.isTwoPlayerGame) {
      this.showScore('second', session.alternate.score);
    }

    this.showScore('first', session.active.score);
  }
}

/**
 * The status panel's bar pieces, as pictures (`assets/graphics/hud/<name>.png`, built into the game like
 * the sprites): a gauge's segment filled or depleted and its end cap, one life and the end cap of the
 * lives bar. Each is one glyph cell in the scene's own colours.
 */
export const hudPictureNames = [
  'stamina-filled',
  'stamina-depleted',
  'stamina-end',
  'life',
  'lives-end',
] as const;

type HudPictureName = (typeof hudPictureNames)[number];

/** A score has six decimal places on the panel, as many as `PlayerState.scorePlaces` keeps. */
const SCORE_DIGITS = 6;
/** The letters of the leader's initials. */
const INITIALS = 3;

/** A score as text: its digits, the leading zeros blank and the last place always hud. */
function scoreText(score: number): string {
  return numberText(score, SCORE_DIGITS);
}

/** The status panel at the top of the screen, painted from the values it shows (`GameHud`). */
export class StatusPanel implements Layer {
  constructor(
    private readonly hud: GameHud,
    private readonly font: Font,
    private readonly pictures: GameArtwork['hud'],
  ) {}

  /**
   * One statement per value, and what is undefined is not painted: the ground shows there. Text is
   * written glyph by glyph and bars are copied as pictures. Later statements cover earlier ones where
   * they share cells.
   */
  draw(picture: Bitmap): void {
    const { hud, font, pictures } = this;

    const text = (at: TextPlace, content: string, colour: number): void => {
      font.draw(picture, at, content, {
        foreground: colour,
        background: SCREEN_COLOURS.ground,
      });
    };

    const bar = (at: TextPlace, name: HudPictureName): void => {
      const bitmap = pictures.get(name);

      if (bitmap === undefined) {
        throw new RangeError(`The panel has no picture ${name}`);
      }

      copyPicture(picture, bitmap, {
        left: at.column * bitmap.width,
        top: at.row * bitmap.height,
      });
    };

    const gauge = (first: TextPlace, stamina: number | undefined): void => {
      if (stamina === undefined) {
        return;
      }

      for (let segment = 0; segment < hudLayout.stamina.segments; segment++) {
        bar(along(first, segment), segment < stamina ? 'stamina-filled' : 'stamina-depleted');
      }

      bar(along(first, hudLayout.stamina.segments), 'stamina-end');
    };

    fillLines(picture, 0, PANEL_HEIGHT, SCREEN_COLOURS.ground);

    if (hud.labelsBuilt) {
      for (const label of hudLayout.labels) {
        text(label.at, label.text, SCREEN_COLOURS.text);
      }
    }

    for (const [index, name] of PANEL_NAMES.entries()) {
      if (hud.panels[name].turnLabel) {
        text(PANELS[name].turn, `${String(index + 1)}UP  S»`, SCREEN_COLOURS.text);
      }
    }

    const stagePanel = hud.stageNumber?.player;

    if (hud.stageNumber && stagePanel) {
      text(
        along(PANELS[stagePanel].stageOnes, 1 - STAGE_NUMBER_CELLS),
        numberText(hud.stageNumber.number, STAGE_NUMBER_CELLS),
        SCREEN_COLOURS.highlight,
      );
    }

    for (const name of PANEL_NAMES) {
      const { score } = hud.panels[name];

      if (score !== undefined) {
        text(PANELS[name].score, scoreText(score), SCREEN_COLOURS.highlight);
      }
    }

    // The leader's initials stand on the second panel's turn cells and cover its label.
    if (hud.leaderName !== undefined) {
      text(
        PANELS.second.turn,
        `${hud.leaderName.slice(0, INITIALS).padEnd(INITIALS)}    `,
        SCREEN_COLOURS.text,
      );
    }

    if (hud.opponentGauge !== undefined) {
      text(hudLayout.opponentLabel, 'ENEMY', SCREEN_COLOURS.text);
    }

    text(
      hudLayout.timer.at,
      hud.clockText(),
      hud.clockReading().dark ? SCREEN_COLOURS.ground : SCREEN_COLOURS.highlight,
    );

    for (const name of PANEL_NAMES) {
      const { lives } = hud.panels[name];

      if (lives !== undefined && lives > 0) {
        for (let life = 0; life < lives; life++) {
          bar(along(PANELS[name].livesRight, life - lives), 'life');
        }

        bar(PANELS[name].livesRight, 'lives-end');
      }
    }

    gauge(hudLayout.stamina.player, hud.playerGauge);
    gauge(hudLayout.stamina.opponent, hud.opponentGauge);
  }
}
