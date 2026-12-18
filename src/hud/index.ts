import { SCREEN_COLOURS } from '../rendering/colour.js';
import type { Font, Layer, Picture, Surface } from '../rendering/index.js';
import { ok, validateInteger, validateObject } from '../utils.js';
import { clock, type HudClock } from './clock.js';
import {
  COLUMN_WIDTH,
  GAUGES,
  LINE_HEIGHT,
  LINES,
  numberText,
  PANEL,
  PANELS,
  type Place,
  STAGE_NUMBER_PLACES,
} from './layout.js';
import type { HudPictureName } from './pictures.js';

const INITIALS = 3;
const SCORE_DIGITS = 6;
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
  readonly pictures: ReadonlyMap<string, Picture>;
}

/** Values currently on screen. Scores and lives change only when the caller displays them. */
export interface Hud extends Layer {
  readonly clock: HudClock;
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
  validateObject(look.pictures, 'HUD pictures');

  if (typeof look.font !== 'function' || typeof look.pictures.get !== 'function') {
    throw new TypeError('The HUD needs a font and a picture map');
  }

  const panels = { first: blankPanel(), second: blankPanel() };
  const display: Hud = {
    clock: clock(),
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
      display.clock.reset();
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
        validateInteger(lives, 'Lives', 0, PANELS.first.livesEnd.x / COLUMN_WIDTH);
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
      draw(surface, look, display);
    },
  };

  return display;
}

/** Draw the background, then the two panels and the shared middle column. */
function draw(surface: Surface, { font, pictures }: Look, display: Hud): void {
  const { text, highlight } = SCREEN_COLOURS;
  const height = LINE_HEIGHT;

  function label(value: string, place: Place & { align?: 'right' }, colour: number): void {
    surface.text(value, { ...place, font, width: value.length * COLUMN_WIDTH, height, colour });
  }

  function pictureOf(name: HudPictureName): Picture {
    const picture = pictures.get(name);

    if (!picture) {
      throw new RangeError(`The panel has no picture ${name}`);
    }

    return picture;
  }

  function piece(name: HudPictureName, left: number, top: number): void {
    surface.picture(pictureOf(name), { left, top, width: COLUMN_WIDTH, height });
  }

  function drawPlayer(side: Side): void {
    const { header, lives, score } = display.panels[side];
    const place = PANELS[side];

    if (header === 'turn') {
      label(TURN_LABELS[side], place.turn, text);
    } else if (header === 'leader') {
      ok(side === 'second');
      const initials = display.leaderInitials.slice(0, INITIALS);

      label(initials.padEnd(TURN_LABELS.second.length), place.turn, text);
    }

    if (display.stageNumber?.player === side) {
      label(numberText(display.stageNumber.number, STAGE_NUMBER_PLACES), place.stage, highlight);
    }

    if (score !== undefined) {
      label(numberText(score, SCORE_DIGITS), place.score, highlight);
    }

    if (lives !== undefined && lives > 0) {
      const { x, top } = place.livesEnd;

      ok(Number.isInteger(lives) && lives * COLUMN_WIDTH <= x);

      for (let life = lives; life > 0; life--) {
        piece('life', x - life * COLUMN_WIDTH, top);
      }

      piece('lives-end', x, top);
    }
  }

  function drawStamina(top: number, segments: number | undefined): void {
    if (segments === undefined) {
      return;
    }

    ok(Number.isInteger(segments) && segments >= 0 && segments <= STAMINA_SEGMENTS);

    for (let i = 0; i < STAMINA_SEGMENTS; i++) {
      piece(
        i < segments ? 'stamina-filled' : 'stamina-depleted',
        GAUGES.left + i * COLUMN_WIDTH,
        top,
      );
    }

    piece('stamina-end', GAUGES.left + STAMINA_SEGMENTS * COLUMN_WIDTH, top);
  }

  surface.picture(pictureOf('background'), PANEL);
  drawPlayer('first');
  drawPlayer('second');

  if (display.labelsVisible) {
    label('TIME', { align: 'right', x: GAUGES.labelsEnd, top: LINES.turn }, text);
    label('PLAYER', { align: 'right', x: GAUGES.labelsEnd, top: LINES.score }, text);
  }

  const digits = display.clock.visibleText();

  if (digits !== undefined) {
    label(digits, { x: GAUGES.left, top: LINES.turn }, highlight);
  }

  if (display.opponentStamina !== undefined) {
    label('ENEMY', { align: 'right', x: GAUGES.labelsEnd, top: LINES.lives }, text);
  }

  drawStamina(LINES.score, display.playerStamina);
  drawStamina(LINES.lives, display.opponentStamina);
}
