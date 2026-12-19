import { simulationSteps } from '../timing.js';
import background from '../../assets/graphics/hud/background.png';
import life from '../../assets/graphics/hud/life.png';
import livesEnd from '../../assets/graphics/hud/lives-end.png';
import staminaFilled from '../../assets/graphics/hud/stamina-filled.png';
import staminaDepleted from '../../assets/graphics/hud/stamina-depleted.png';
import staminaEnemy from '../../assets/graphics/hud/stamina-enemy.png';
import staminaEnd from '../../assets/graphics/hud/stamina-end.png';
import { SCREEN_COLORS } from '../rendering/color.js';
import type { Font, Image, Surface } from '../rendering/index.js';
import { validateFont } from '../rendering/validation.js';
import { HUD_HEIGHT, TextCell } from '../geometry.js';
import { CLOCK_DIGITS, type Hud, type Side, STAGE_DIGITS } from './index.js';
import { formatCounter, ok, validateBoolean, validateInteger, validateObject } from '../utils.js';

const LOW_TIME_SECONDS = 10;
const FLASH_MS = 167;

const INITIALS = 3;
const SCORE_DIGITS = 6;
// The lives end beneath the last score digit and can fill the left margin, too.
const LIFE_SLOTS = SCORE_DIGITS + 1;
const STAMINA_SEGMENTS = 10;
const TURN_LABELS = { first: '1UP  ST', second: '2UP  ST' };

interface PlayerPanel {
  header?: 'turn' | 'leader' | undefined;
  score?: number;
  lives?: number | undefined;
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
        warningCountdown = simulationSteps(FLASH_MS);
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

      // Keep the values shown at this update even if a fighter leaves before the draw.
      playerHealth = health;
      opponentHealth = opponent?.state.health;
    },
    draw,
  };

  function artwork(source: Image): Image {
    return source.name === undefined ? source : (pictures?.get(source.name) ?? source);
  }

  function draw(surface: Surface): void {
    const { text, highlight, cyan, coral } = SCREEN_COLORS;
    // Three rows with a gutter between them. One icon is the size of one text cell.
    const { height, width: column } = TextCell;
    const headerLine = 1;
    const playerWidth = 27.5;
    const labelEnd = 45;
    const barStart = labelEnd + column;
    const scoreLine = 6;
    const livesLine = 11;

    function label(value: string, x: number, top: number, color: number): void {
      surface.draw(x, top, font, value, { width: value.length * column, height, color });
    }

    function caption(value: string, top: number, color: number): void {
      surface.draw(labelEnd, top, font, value, {
        align: 'right',
        width: value.length * column,
        height,
        color,
      });
    }

    function piece(picture: Image, left: number, top: number): void {
      surface.draw(left, top, artwork(picture), { width: column, height });
    }

    function drawPlayer(side: Side, left: number): void {
      const { header, lives, score } = panels[side];
      const scoreLeft = left + column;
      const scoreRight = scoreLeft + SCORE_DIGITS * column;

      if (header === 'turn') {
        label(TURN_LABELS[side], scoreLeft, headerLine, side === 'first' ? cyan : coral);
      } else if (header === 'leader') {
        ok(side === 'second');
        const initials = leaderInitials.slice(0, INITIALS);

        label(`HI  ${initials}`, scoreLeft, headerLine, text);
      }

      if (stageNumber?.player === side) {
        label(
          formatCounter(stageNumber.number, STAGE_DIGITS),
          scoreRight + column,
          headerLine,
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

    function drawStamina(top: number, health: number | undefined, segment: Image): void {
      if (health === undefined) {
        return;
      }

      // A finishing hit can leave health below zero. Only the ten visible segments count.
      for (let i = 0; i < STAMINA_SEGMENTS; i++) {
        piece(i < health ? segment : staminaDepleted, barStart + i * column, top);
      }

      piece(staminaEnd, barStart + STAMINA_SEGMENTS * column, top);
    }

    surface.draw(0, 0, artwork(background), { width: 100, height: HUD_HEIGHT });
    drawPlayer('first', 0);
    drawPlayer('second', 100 - playerWidth);

    if (labelsVisible) {
      caption('TIME', headerLine, text);
      caption('PLAYER', scoreLine, cyan);
    }

    if (!clockDark) {
      label(clock, barStart, headerLine, highlight);
    }

    if (opponentHealth !== undefined) {
      caption('ENEMY', livesLine, coral);
    }

    drawStamina(scoreLine, playerHealth, staminaFilled);
    drawStamina(livesLine, opponentHealth, staminaEnemy);
  }
}
