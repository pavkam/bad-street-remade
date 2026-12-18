import background from '../../assets/graphics/hud/background.png';
import life from '../../assets/graphics/hud/life.png';
import livesEnd from '../../assets/graphics/hud/lives-end.png';
import staminaFilled from '../../assets/graphics/hud/stamina-filled.png';
import staminaDepleted from '../../assets/graphics/hud/stamina-depleted.png';
import staminaEnd from '../../assets/graphics/hud/stamina-end.png';
import { SCREEN_COLOURS } from '../rendering/colour.js';
import type { Font, Layer, NamedPicture, Picture, Surface } from '../rendering/index.js';
import { ok, validateInteger, validateObject } from '../utils.js';

/** Percentage of screen height reserved above the street, including the spacer. */
export const HUD_HEIGHT = 16;

/** Number of digits on the stage clock. Street time limits must fit. */
export const CLOCK_DIGITS = 3;

const LOW_TIME_SECONDS = 10;
const FLASH_FRAMES = 3;
const STAGE_DIGITS = 2;

const INITIALS = 3;
const SCORE_DIGITS = 6;
// The lives end beneath the last score digit and can fill the left margin, too.
const LIFE_SLOTS = SCORE_DIGITS + 1;
const STAMINA_SEGMENTS = 10;
const TURN_LABELS = { first: '1UP  S»', second: '2UP  S»' };

type Side = keyof typeof TURN_LABELS;

interface PlayerPanel {
  header: 'turn' | 'leader' | undefined;
  score: number | undefined;
  lives: number | undefined;
}

interface Look {
  readonly font: Font;
  /** Optional replacements keyed by the imported filename without its extension. */
  readonly pictures?: ReadonlyMap<string, Picture> | undefined;
}

/** Values currently on screen. Scores and lives change only when the caller displays them. */
export interface Hud extends Layer {
  clockSeconds: number | undefined;
  clockDark: boolean;
  warningCountdown: number;
  showTime(seconds: number): void;
  holdClock(): void;
  releaseClock(): void;
  resetFlash(): void;
  blinkLowTimeWarning(): void;
  /** The time bonus uses the digits even during the dark half of a flash. */
  clockText(): string;
  readonly panels: Record<Side, PlayerPanel>;
  labelsVisible: boolean;
  leaderInitials: string;
  stageNumber: { player: Side; number: number } | undefined;
  playerStamina: number | undefined;
  opponentStamina: number | undefined;
  reset(): void;
  showTurn(player: Side, twoPlayers: boolean): void;
  showStage(player: Side, stage: number): void;
  showScore(player: Side | undefined, score: number): void;
  showLives(player: Side | undefined, lives: number | undefined): void;
  showLeader(leader: { name: string; score: number }): void;
  startStamina(): void;
  updateStamina(player: number, opponent?: number): void;
}

function numberText(value: number, places: number): string {
  return String(value % 10 ** places).padStart(places, ' ');
}

/** The stage number on both the card and the HUD wraps to zero after 99. */
export function stageText(stage: number): string {
  validateInteger(stage, 'Stage');

  return numberText(stage, STAGE_DIGITS);
}

function blankPanel(): PlayerPanel {
  return { header: undefined, score: undefined, lives: undefined };
}

function checkSide(player: unknown): void {
  if (player !== 'first' && player !== 'second') {
    throw new RangeError('Expected the first or second player');
  }
}

function stamina(health: number): number {
  validateInteger(health, 'Health', Number.MIN_SAFE_INTEGER);

  // A finishing hit can take health below zero. The empty bar stays visible.
  return Math.max(0, Math.min(health, STAMINA_SEGMENTS));
}

/** A status panel that draws the supplied values without reading the game or advancing play. */
export function hud(look: Look): Hud {
  validateObject(look, 'HUD options');

  if (typeof look.font !== 'function') {
    throw new TypeError('The HUD needs a font');
  }

  if (look.pictures !== undefined) {
    validateObject(look.pictures, 'HUD pictures');

    if (typeof look.pictures.get !== 'function') {
      throw new TypeError('HUD pictures must support get()');
    }
  }

  // Keep the previous reading while the next street scrolls in.
  let held: { clockSeconds: number | undefined; clockDark: boolean } | undefined;
  const panels = { first: blankPanel(), second: blankPanel() };
  const display: Hud = {
    clockSeconds: undefined,
    clockDark: false,
    warningCountdown: 0,
    panels,
    labelsVisible: false,
    leaderInitials: 'TOP',
    stageNumber: undefined,
    playerStamina: undefined,
    opponentStamina: undefined,
    reset() {
      display.labelsVisible = true;
      panels.first = blankPanel();
      panels.second = blankPanel();
      display.stageNumber = undefined;
      display.playerStamina = undefined;
      display.opponentStamina = undefined;
      display.clockSeconds = undefined;
      display.clockDark = false;
      held = undefined;
    },
    showTime(seconds) {
      validateInteger(seconds, 'Clock seconds');
      display.clockSeconds = seconds;
    },
    holdClock() {
      held = { clockSeconds: display.clockSeconds, clockDark: display.clockDark };
    },
    releaseClock() {
      held = undefined;
    },
    clockText() {
      const { clockSeconds } = held ?? display;

      return clockSeconds === undefined
        ? ' '.repeat(CLOCK_DIGITS)
        : numberText(clockSeconds, CLOCK_DIGITS);
    },
    resetFlash() {
      display.clockDark = false;
      display.warningCountdown = 0;
    },
    blinkLowTimeWarning() {
      if (display.clockSeconds === undefined || display.clockSeconds >= LOW_TIME_SECONDS) {
        return;
      }

      ok(display.warningCountdown >= 0 && display.warningCountdown < FLASH_FRAMES);

      if (display.warningCountdown === 0) {
        display.warningCountdown = FLASH_FRAMES;
        display.clockDark = !display.clockDark;
      }

      display.warningCountdown--;
    },
    showTurn(player, twoPlayers) {
      checkSide(player);

      if (typeof twoPlayers !== 'boolean') {
        throw new TypeError('Expected a two-player flag');
      }

      if (twoPlayers) {
        panels[player === 'first' ? 'second' : 'first'].header = undefined;
      }

      panels[player].header = 'turn';
    },
    showStage(player, stage) {
      checkSide(player);
      validateInteger(stage, 'Stage');
      display.stageNumber = { player, number: stage };
    },
    showScore(player, score) {
      validateInteger(score, 'Score');

      if (player !== undefined) {
        checkSide(player);
        panels[player].score = score;
      }
    },
    showLives(player, lives) {
      if (lives !== undefined) {
        validateInteger(lives, 'Lives', 0, LIFE_SLOTS);
      }

      if (player !== undefined) {
        checkSide(player);
        panels[player].lives = lives;
      }
    },
    showLeader({ name, score }) {
      if (typeof name !== 'string') {
        throw new TypeError('Expected leader initials');
      }

      display.showScore('second', score);

      // An empty score table leaves the previous initials in place.
      if (score !== 0) {
        display.leaderInitials = name;
      }

      panels.second.header = 'leader';
    },
    startStamina() {
      display.playerStamina = STAMINA_SEGMENTS;
      display.opponentStamina = undefined;
    },
    updateStamina(player, opponent) {
      const current = stamina(player);

      display.opponentStamina = opponent === undefined ? undefined : stamina(opponent);

      if (display.playerStamina !== undefined) {
        display.playerStamina = current;
      }
    },
    draw(surface) {
      draw(surface, look, display, (held ?? display).clockDark);
    },
  };

  return display;
}

/** Draw the background, then the two panels and the shared middle column. */
function draw(surface: Surface, { font, pictures }: Look, display: Hud, clockDark: boolean): void {
  const { text, highlight } = SCREEN_COLOURS;
  // Three rows and a spacer. Widths are percentages of the screen, one character per segment.
  const rows = 4;
  const height = HUD_HEIGHT / rows;
  const column = 2.5;
  const playerWidth = 27.5;
  const headerInset = 7.5;
  const labelEnd = 45;
  const barStart = labelEnd + column;
  const scoreLine = height;
  const livesLine = 2 * height;

  function label(value: string, x: number, top: number, colour: number): void {
    surface.text(value, { x, top, font, width: value.length * column, height, colour });
  }

  function caption(value: string, top: number): void {
    surface.text(value, {
      x: labelEnd,
      top,
      align: 'right',
      font,
      width: value.length * column,
      height,
      colour: text,
    });
  }

  function piece(picture: NamedPicture, left: number, top: number): void {
    surface.picture(pictures?.get(picture.name) ?? picture, { left, top, width: column, height });
  }

  function drawPlayer(side: Side, left: number): void {
    const { header, lives, score } = display.panels[side];
    const scoreLeft = left + column;
    const scoreRight = scoreLeft + SCORE_DIGITS * column;

    if (header === 'turn') {
      label(TURN_LABELS[side], left + headerInset, 0, text);
    } else if (header === 'leader') {
      ok(side === 'second');
      const initials = display.leaderInitials.slice(0, INITIALS);

      label(initials.padEnd(TURN_LABELS.second.length), left + headerInset, 0, text);
    }

    if (display.stageNumber?.player === side) {
      label(stageText(display.stageNumber.number), scoreRight + column, scoreLine, highlight);
    }

    if (score !== undefined) {
      label(numberText(score, SCORE_DIGITS), scoreLeft, scoreLine, highlight);
    }

    if (lives !== undefined && lives > 0) {
      ok(Number.isInteger(lives) && lives <= LIFE_SLOTS);

      for (let remaining = lives; remaining > 0; remaining--) {
        piece(life, scoreRight - remaining * column, livesLine);
      }

      piece(livesEnd, scoreRight, livesLine);
    }
  }

  function drawStamina(top: number, segments: number | undefined): void {
    if (segments === undefined) {
      return;
    }

    ok(Number.isInteger(segments) && segments >= 0 && segments <= STAMINA_SEGMENTS);

    for (let i = 0; i < STAMINA_SEGMENTS; i++) {
      piece(i < segments ? staminaFilled : staminaDepleted, barStart + i * column, top);
    }

    piece(staminaEnd, barStart + STAMINA_SEGMENTS * column, top);
  }

  surface.picture(pictures?.get(background.name) ?? background, {
    left: 0,
    top: 0,
    width: 100,
    height: HUD_HEIGHT,
  });
  drawPlayer('first', 0);
  drawPlayer('second', 100 - playerWidth);

  if (display.labelsVisible) {
    caption('TIME', 0);
    caption('PLAYER', scoreLine);
  }

  if (!clockDark) {
    label(display.clockText(), barStart, 0, highlight);
  }

  if (display.opponentStamina !== undefined) {
    caption('ENEMY', livesLine);
  }

  drawStamina(scoreLine, display.playerStamina);
  drawStamina(livesLine, display.opponentStamina);
}
