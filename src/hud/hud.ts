import { simulationSteps } from '../timing.js';
import background from '../../assets/graphics/hud/background.png';
import life from '../../assets/graphics/hud/life.png';
import grin from '../../assets/graphics/hud/brawler-grin.png';
import blink from '../../assets/graphics/hud/brawler-blink.png';
import ouch from '../../assets/graphics/hud/brawler-ouch.png';
import growl from '../../assets/graphics/hud/bulldog-grin.png';
import pant from '../../assets/graphics/hud/bulldog-pant.png';
import yelp from '../../assets/graphics/hud/bulldog-ouch.png';
import sausage from '../../assets/graphics/hud/sausage.png';
import pow from '../../assets/graphics/hud/pow.png';
import staminaFilled from '../../assets/graphics/hud/stamina-filled.png';
import staminaDepleted from '../../assets/graphics/hud/stamina-depleted.png';
import staminaEnemy from '../../assets/graphics/hud/stamina-enemy.png';
import staminaEnd from '../../assets/graphics/hud/stamina-end.png';
import type { Unit } from '../units/unit.js';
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
// The clothesline fits seven pairs of spare shorts.
const LIFE_SLOTS = 7;
const STAMINA_SEGMENTS = 10;
const TURN_LABELS = { first: '1P ST', second: '2P ST' };
const BLINK_INTERVAL_MS = 2400;
const BLINK_MS = 112;
const PANT_MS = 335;
const RECOIL_MS = 445;
const BLINK_PERIOD = simulationSteps(BLINK_INTERVAL_MS);
const BLINK_DURATION = simulationSteps(BLINK_MS);
const PANT_DURATION = simulationSteps(PANT_MS);
const HIT_DURATION = simulationSteps(RECOIL_MS);
const FLASH_DURATION = simulationSteps(FLASH_MS);

interface Jaw {
  health: number | undefined;
  recoil: number;
}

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
  const player: Jaw = { health: undefined, recoil: 0 };
  const enemy: Jaw = { health: undefined, recoil: 0 };
  let lastOpponent: Unit | undefined;
  let active: Side = 'first';
  let animationFrame = 0;
  let clock = ' '.repeat(CLOCK_DIGITS);
  let warningFrame = 0;

  return {
    reset() {
      labelsVisible = true;
      panels.first = {};
      panels.second = {};
      stageNumber = undefined;
      player.health = undefined;
      enemy.health = undefined;
      active = 'first';
      rest();
      clock = ' '.repeat(CLOCK_DIGITS);
    },
    showTime(seconds, mode = 'paused') {
      validateInteger(seconds, 'seconds');

      if (!['running', 'paused'].includes(mode)) {
        throw new RangeError('Expected a running or paused clock');
      }

      clock = formatCounter(seconds, CLOCK_DIGITS);

      if (mode === 'paused') {
        rest();

        return;
      }

      animationFrame++;
      player.recoil = Math.max(0, player.recoil - 1);
      enemy.recoil = Math.max(0, enemy.recoil - 1);
      warningFrame = seconds < LOW_TIME_SECONDS ? (warningFrame % (2 * FLASH_DURATION)) + 1 : 0;
    },
    showTurn(player, twoPlayers) {
      validatePlayer(player);
      validateBoolean(twoPlayers, 'twoPlayers');

      if (twoPlayers) {
        panels[player === 'first' ? 'second' : 'first'].header = undefined;
      }

      active = player;
      rest();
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
      updateJaw(player, health, animationFrame > 0);
      // A new opponent can start with fewer teeth. That is not a hit.
      updateJaw(enemy, opponent?.state.health, animationFrame > 0 && opponent === lastOpponent);
      lastOpponent = opponent;
    },
    draw,
  };

  function rest(): void {
    warningFrame = 0;
    animationFrame = 0;
    player.recoil = 0;
    enemy.recoil = 0;
    lastOpponent = undefined;
  }

  function artwork(source: Image): Image {
    return source.name === undefined ? source : (pictures?.get(source.name) ?? source);
  }

  function draw(surface: Surface): void {
    const { text, highlight, cyan, coral } = SCREEN_COLORS;
    // Three rows with a gutter between them. One icon is the size of one text cell.
    const { height, width: column } = TextCell;
    const clockDark = warningFrame > 0 && warningFrame <= FLASH_DURATION;
    const headerLine = 1;
    const firstLeft = 10;
    const secondLeft = 73.75;
    const headerWidth = TURN_LABELS.first.length * column;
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

      if (header === 'turn') {
        label(TURN_LABELS[side], left, headerLine, side === 'first' ? cyan : coral);
      } else if (header === 'leader') {
        ok(side === 'second');
        const initials = leaderInitials.slice(0, INITIALS);

        label(`HI  ${initials}`, left, headerLine, text);

        if (!lives) {
          const sausageLeft = 80;

          surface.draw(sausageLeft, livesLine, artwork(sausage), { width: 8.75, height });
        }
      }

      if (stageNumber?.player === side) {
        label(
          formatCounter(stageNumber.number, STAGE_DIGITS),
          left + headerWidth,
          headerLine,
          highlight,
        );
      }

      if (score !== undefined) {
        label(formatCounter(score, SCORE_DIGITS), left, scoreLine, highlight);
      }

      if (lives !== undefined && lives > 0) {
        ok(Number.isInteger(lives) && lives <= LIFE_SLOTS);

        for (let i = 0; i < lives; i++) {
          piece(life, left + i * column, livesLine);
        }
      }
    }

    function drawStamina(top: number, { health, recoil }: Jaw, segment: Image): void {
      if (health === undefined) {
        return;
      }

      for (let i = 0; i < STAMINA_SEGMENTS; i++) {
        piece(i < health ? segment : staminaDepleted, barStart + i * column, top);
      }

      const lip = artwork(staminaEnd);

      surface.draw(barStart - column / 2, top, lip, { width: column / 2, height, mirrored: true });
      surface.draw(barStart + STAMINA_SEGMENTS * column, top, lip, { width: column / 2, height });

      if (recoil > HIT_DURATION - FLASH_DURATION) {
        piece(pow, barStart + health * column, top);
      }
    }

    surface.draw(0, 0, artwork(background), { width: 100, height: HUD_HEIGHT });
    drawPlayer('first', firstLeft);
    drawPlayer('second', secondLeft);

    if (labelsVisible) {
      const mirrored = active === 'second';
      const width = 8.75;
      const right = 100 - width;
      const blinking = animationFrame % BLINK_PERIOD >= BLINK_PERIOD - BLINK_DURATION;
      const panting = Math.floor(animationFrame / PANT_DURATION) % 2 === 1;
      const hero = player.recoil ? ouch : blinking ? blink : grin;
      const dog = enemy.recoil ? yelp : panting ? pant : growl;

      surface.draw(mirrored ? right : 0, 0, artwork(hero), { width, height: HUD_HEIGHT, mirrored });
      surface.draw(mirrored ? 0 : right, 0, artwork(dog), { width, height: HUD_HEIGHT, mirrored });

      if (warningFrame ? clockDark : panting) {
        const fuseTip = 67.5;

        piece(pow, fuseTip, headerLine);
      }

      caption('TIME', headerLine, text);
      caption('PLAYER', scoreLine, cyan);
    }

    if (!clockDark) {
      label(clock, barStart, headerLine, highlight);
    }

    if (enemy.health !== undefined) {
      caption('ENEMY', livesLine, coral);
    }

    drawStamina(scoreLine, player, staminaFilled);
    drawStamina(livesLine, enemy, staminaEnemy);
  }
}

/** Only a lost visible tooth starts a reaction. A hidden or replenished bar clears it. */
function updateJaw(jaw: Jaw, value: number | undefined, sameFighter: boolean): void {
  const next = value === undefined ? undefined : Math.min(STAMINA_SEGMENTS, Math.max(0, value));

  if (!sameFighter || jaw.health === undefined || next === undefined || next > jaw.health) {
    jaw.recoil = 0;
  } else if (next < jaw.health) {
    jaw.recoil = HIT_DURATION;
  }

  jaw.health = next;
}
