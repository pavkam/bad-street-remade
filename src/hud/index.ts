import background from '../../assets/graphics/hud/background.png';
import life from '../../assets/graphics/hud/life.png';
import livesEnd from '../../assets/graphics/hud/lives-end.png';
import staminaFilled from '../../assets/graphics/hud/stamina-filled.png';
import staminaDepleted from '../../assets/graphics/hud/stamina-depleted.png';
import staminaEnd from '../../assets/graphics/hud/stamina-end.png';
import { SCREEN_COLORS } from '../rendering/color.js';
import type { Font, Image, Surface } from '../rendering/index.js';
import { validateFont } from '../rendering/validation.js';
import type { Unit } from '../units/unit.js';
import { formatCounter, ok, validateBoolean, validateInteger, validateObject } from '../utils.js';

/** Percentage of screen height reserved above the street, including the spacer. */
export const HUD_HEIGHT = 16;

/** Number of digits on the stage clock. Street time limits must fit. */
export const CLOCK_DIGITS = 3;

/** Width shared by the stage card and the player panel. */
export const STAGE_DIGITS = 2;

const LOW_TIME_SECONDS = 10;
const FLASH_FRAMES = 3;

const INITIALS = 3;
const SCORE_DIGITS = 6;
// The lives end beneath the last score digit and can fill the left margin, too.
const LIFE_SLOTS = SCORE_DIGITS + 1;
const STAMINA_SEGMENTS = 10;
const TURN_LABELS = { first: '1UP  S»', second: '2UP  S»' };

type Side = keyof typeof TURN_LABELS;

interface PlayerPanel {
  header?: 'turn' | 'leader' | undefined;
  score?: number;
  lives?: number | undefined;
}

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

function validatePlayer(player: unknown): void {
  if (player !== 'first' && player !== 'second') {
    throw new RangeError('player must be first or second');
  }
}

/** A status panel that draws the supplied values without reading the game or advancing play. */
export function hud(look: {
  readonly font: Font;
  /** Optional replacements keyed by the imported filename without its extension. */
  readonly pictures?: ReadonlyMap<string, Image> | undefined;
}): Hud {
  validateObject(look, 'look');
  validateFont(look.font);

  if (look.pictures !== undefined) {
    validateObject(look.pictures, 'look.pictures');

    if (typeof look.pictures.get !== 'function') {
      throw new TypeError('HUD pictures must support get()');
    }
  }

  const { font, pictures } = look;
  const panels: Record<Side, PlayerPanel> = { first: {}, second: {} };
  let labelsVisible = false;
  let leaderInitials = 'TOP';
  let stageNumber: { player: Side; number: number } | undefined;
  let playerHealth: number | undefined;
  let opponentHealth: number | undefined;
  let clock = ' '.repeat(CLOCK_DIGITS);
  let clockDark = false;
  let warningCountdown = 0;

  return {
    reset() {
      labelsVisible = true;
      panels.first = {};
      panels.second = {};
      stageNumber = undefined;
      playerHealth = undefined;
      opponentHealth = undefined;
      clock = ' '.repeat(CLOCK_DIGITS);
      clockDark = false;
      warningCountdown = 0;
    },
    showTime(seconds, mode = 'paused') {
      validateInteger(seconds, 'seconds');

      if (!['running', 'paused'].includes(mode)) {
        throw new RangeError('Expected a running or paused clock');
      }

      clock = formatCounter(seconds, CLOCK_DIGITS);

      if (mode === 'paused' || seconds >= LOW_TIME_SECONDS) {
        clockDark = false;
        warningCountdown = 0;

        return;
      }

      if (warningCountdown === 0) {
        warningCountdown = FLASH_FRAMES;
        clockDark = !clockDark;
      }

      warningCountdown--;
    },
    showTurn(player, twoPlayers) {
      validatePlayer(player);
      validateBoolean(twoPlayers, 'twoPlayers');

      if (twoPlayers) {
        panels[player === 'first' ? 'second' : 'first'].header = undefined;
      }

      panels[player].header = 'turn';
    },
    showPlayer(player, values) {
      validateObject(values, 'values');

      const { score, lives, stage } = values;

      if (score !== undefined) {
        validateInteger(score, 'score');
      }

      if (lives !== undefined) {
        validateInteger(lives, 'lives', 0, LIFE_SLOTS);
      }

      if (stage !== undefined) {
        validateInteger(stage, 'stage');
      }

      if (player === undefined) {
        return;
      }

      validatePlayer(player);

      const panel = panels[player];

      if (score !== undefined) {
        panel.score = score;
      }

      if ('lives' in values) {
        panel.lives = lives;
      }

      if (stage !== undefined) {
        stageNumber = { player, number: stage };
      }
    },
    showLeader({ name, score }) {
      if (typeof name !== 'string') {
        throw new TypeError('Expected leader initials');
      }

      validateInteger(score, 'score');

      // An empty score table leaves the previous initials in place.
      if (score !== 0) {
        leaderInitials = name;
      }

      panels.second.score = score;
      panels.second.header = 'leader';
    },
    showStamina(health, opponent) {
      if (health !== undefined) {
        validateInteger(health, 'health', Number.MIN_SAFE_INTEGER);
      }

      if (opponent !== undefined) {
        validateObject(opponent, 'opponent');
        validateObject(opponent.state, 'opponent.state');
        validateInteger(opponent.state.health, 'opponent.state.health', Number.MIN_SAFE_INTEGER);
      }

      // A unit's slot can be reused before the next panel update.
      playerHealth = health;
      opponentHealth = opponent?.state.health;
    },
    draw,
  };

  function artwork(source: Image): Image {
    return source.name === undefined ? source : (pictures?.get(source.name) ?? source);
  }

  function draw(surface: Surface): void {
    const { text, highlight } = SCREEN_COLORS;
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

    function label(value: string, x: number, top: number, color: number): void {
      surface.text(value, font, { x, top, width: value.length * column, height, color });
    }

    function caption(value: string, top: number): void {
      surface.text(value, font, {
        x: labelEnd,
        top,
        align: 'right',
        width: value.length * column,
        height,
        color: text,
      });
    }

    function piece(picture: Image, left: number, top: number): void {
      surface.image(artwork(picture), { left, top, width: column, height });
    }

    function drawPlayer(side: Side, left: number): void {
      const { header, lives, score } = panels[side];
      const scoreLeft = left + column;
      const scoreRight = scoreLeft + SCORE_DIGITS * column;

      if (header === 'turn') {
        label(TURN_LABELS[side], left + headerInset, 0, text);
      } else if (header === 'leader') {
        ok(side === 'second');
        const initials = leaderInitials.slice(0, INITIALS);

        label(initials.padEnd(TURN_LABELS.second.length), left + headerInset, 0, text);
      }

      if (stageNumber?.player === side) {
        label(
          formatCounter(stageNumber.number, STAGE_DIGITS),
          scoreRight + column,
          scoreLine,
          highlight,
        );
      }

      if (score !== undefined) {
        label(formatCounter(score, SCORE_DIGITS), scoreLeft, scoreLine, highlight);
      }

      if (lives !== undefined && lives > 0) {
        ok(Number.isInteger(lives) && lives <= LIFE_SLOTS);

        for (let remaining = lives; remaining > 0; remaining--) {
          piece(life, scoreRight - remaining * column, livesLine);
        }

        piece(livesEnd, scoreRight, livesLine);
      }
    }

    function drawStamina(top: number, health: number | undefined): void {
      if (health === undefined) {
        return;
      }

      // A finishing hit can leave health below zero. Only the ten visible segments count.
      for (let i = 0; i < STAMINA_SEGMENTS; i++) {
        piece(i < health ? staminaFilled : staminaDepleted, barStart + i * column, top);
      }

      piece(staminaEnd, barStart + STAMINA_SEGMENTS * column, top);
    }

    surface.image(artwork(background), { width: 100, height: HUD_HEIGHT });
    drawPlayer('first', 0);
    drawPlayer('second', 100 - playerWidth);

    if (labelsVisible) {
      caption('TIME', 0);
      caption('PLAYER', scoreLine);
    }

    if (!clockDark) {
      label(clock, barStart, 0, highlight);
    }

    if (opponentHealth !== undefined) {
      caption('ENEMY', livesLine);
    }

    drawStamina(scoreLine, playerHealth);
    drawStamina(livesLine, opponentHealth);
  }
}
