import { simulationSteps } from '../timing.js';
import background from '../../assets/graphics/hud/background.png';
import life from '../../assets/graphics/hud/life.png';
import grin from '../../assets/graphics/hud/brawler-grin.png';
import blink from '../../assets/graphics/hud/brawler-blink.png';
import ouch from '../../assets/graphics/hud/brawler-ouch.png';
import growl from '../../assets/graphics/hud/bulldog-grin.png';
import pant from '../../assets/graphics/hud/bulldog-pant.png';
import yelp from '../../assets/graphics/hud/bulldog-ouch.png';
import businessmanGrin from '../../assets/graphics/hud/businessman-grin.png';
import businessmanIdle from '../../assets/graphics/hud/businessman-idle.png';
import businessmanOuch from '../../assets/graphics/hud/businessman-ouch.png';
import catGrin from '../../assets/graphics/hud/cat-grin.png';
import catIdle from '../../assets/graphics/hud/cat-idle.png';
import catOuch from '../../assets/graphics/hud/cat-ouch.png';
import catLadyGrin from '../../assets/graphics/hud/cat-lady-grin.png';
import catLadyIdle from '../../assets/graphics/hud/cat-lady-idle.png';
import catLadyOuch from '../../assets/graphics/hud/cat-lady-ouch.png';
import pimpGrin from '../../assets/graphics/hud/pimp-grin.png';
import pimpIdle from '../../assets/graphics/hud/pimp-idle.png';
import pimpOuch from '../../assets/graphics/hud/pimp-ouch.png';
import streetGirlGrin from '../../assets/graphics/hud/street-girl-grin.png';
import streetGirlIdle from '../../assets/graphics/hud/street-girl-idle.png';
import streetGirlOuch from '../../assets/graphics/hud/street-girl-ouch.png';
import oldManGrin from '../../assets/graphics/hud/old-man-grin.png';
import oldManIdle from '../../assets/graphics/hud/old-man-idle.png';
import oldManOuch from '../../assets/graphics/hud/old-man-ouch.png';
import thugGrin from '../../assets/graphics/hud/thug-grin.png';
import thugIdle from '../../assets/graphics/hud/thug-idle.png';
import thugOuch from '../../assets/graphics/hud/thug-ouch.png';
import grannyGrin from '../../assets/graphics/hud/granny-grin.png';
import grannyIdle from '../../assets/graphics/hud/granny-idle.png';
import grannyOuch from '../../assets/graphics/hud/granny-ouch.png';
import shortyGrin from '../../assets/graphics/hud/shorty-grin.png';
import shortyIdle from '../../assets/graphics/hud/shorty-idle.png';
import shortyOuch from '../../assets/graphics/hud/shorty-ouch.png';
import bruiserGrin from '../../assets/graphics/hud/bruiser-grin.png';
import bruiserIdle from '../../assets/graphics/hud/bruiser-idle.png';
import bruiserOuch from '../../assets/graphics/hud/bruiser-ouch.png';
import dribblerGrin from '../../assets/graphics/hud/dribbler-grin.png';
import dribblerIdle from '../../assets/graphics/hud/dribbler-idle.png';
import dribblerOuch from '../../assets/graphics/hud/dribbler-ouch.png';
import bikerGrin from '../../assets/graphics/hud/biker-grin.png';
import bikerIdle from '../../assets/graphics/hud/biker-idle.png';
import bikerOuch from '../../assets/graphics/hud/biker-ouch.png';
import blackBeltGrin from '../../assets/graphics/hud/black-belt-grin.png';
import blackBeltIdle from '../../assets/graphics/hud/black-belt-idle.png';
import blackBeltOuch from '../../assets/graphics/hud/black-belt-ouch.png';
import gorillaGrin from '../../assets/graphics/hud/gorilla-grin.png';
import gorillaIdle from '../../assets/graphics/hud/gorilla-idle.png';
import gorillaOuch from '../../assets/graphics/hud/gorilla-ouch.png';
import sausage from '../../assets/graphics/hud/sausage.png';
import pow from '../../assets/graphics/hud/pow.png';
import staminaFilled from '../../assets/graphics/hud/stamina-filled.png';
import staminaDepleted from '../../assets/graphics/hud/stamina-depleted.png';
import staminaEnemy from '../../assets/graphics/hud/stamina-enemy.png';
import staminaEnd from '../../assets/graphics/hud/stamina-end.png';
import toothA from '../../assets/graphics/hud/loose-tooth-a.png';
import toothB from '../../assets/graphics/hud/loose-tooth-b.png';
import toothC from '../../assets/graphics/hud/loose-tooth-c.png';
import toothD from '../../assets/graphics/hud/loose-tooth-d.png';
import fangA from '../../assets/graphics/hud/loose-fang-a.png';
import fangB from '../../assets/graphics/hud/loose-fang-b.png';
import fangC from '../../assets/graphics/hud/loose-fang-c.png';
import fangD from '../../assets/graphics/hud/loose-fang-d.png';
import { fallingOn, type FallingTooth, toothFlight } from './falling-tooth.js';
import type { Unit } from '../units/unit.js';
import { SCREEN_COLORS } from '../rendering/color.js';
import type { Font, Image, Surface } from '../rendering/index.js';
import { validateFont } from '../rendering/validation.js';
import { DefaultResolution, HUD_HEIGHT, TextCell } from '../geometry.js';
import { CLOCK_DIGITS, type Hud, STAGE_DIGITS } from './index.js';
import { formatCounter, ok, validateBoolean, validateInteger, validateObject } from '../utils.js';

const LOW_TIME_SECONDS = 10;
const FLASH_MS = 167;

const INITIALS = 3;
const SCORE_DIGITS = 6;
// The clothesline fits seven pairs of spare shorts.
const LIFE_SLOTS = 7;
const STAMINA_SEGMENTS = 10;
const PERCENT = 100;
// One pixel of the original 320 × 200 screen, in percents.
const NATIVE_X = PERCENT / DefaultResolution.width;
const NATIVE_Y = PERCENT / DefaultResolution.height;
// The original's header: the player's number and the stage.
const PLAYER_LABEL = '1P ST';
/** Stands where the lives are counted while a tester's game never runs out of them. */
const ENDLESS_LABEL = 'GOD MODE';
const BLINK_INTERVAL_MS = 2400;
const BLINK_MS = 112;
const PANT_MS = 335;
const RECOIL_MS = 445;
const GAG_INTERVAL_MS = 2000;
const GAG_MS = 556;
const GAG_PERIOD = simulationSteps(GAG_INTERVAL_MS);
const GAG_DURATION = simulationSteps(GAG_MS);

/** An opponent's three portraits: at rest, in the idle gag and seeing stars. */
interface Mugshot {
  /** A panting dog keeps at it. Everyone else holds the gag only now and then. */
  readonly panting?: boolean;
  readonly rest: Image;
  readonly idle: Image;
  readonly dazed: Image;
}

// The bulldog is the house mascot. He stands in when nobody has a portrait of their own.
const MASCOT: Mugshot = { panting: true, rest: growl, idle: pant, dazed: yelp };
const SHORTY: Mugshot = { rest: shortyGrin, idle: shortyIdle, dazed: shortyOuch };

/** Portraits by the role a unit declares. Invisible or not, Shorty keeps his hat. */
const MUGSHOTS: ReadonlyMap<string, Mugshot> = new Map([
  ['thug', { rest: thugGrin, idle: thugIdle, dazed: thugOuch }],
  ['granny', { rest: grannyGrin, idle: grannyIdle, dazed: grannyOuch }],
  ['shorty', SHORTY],
  ['invisible-shorty', SHORTY],
  ['bruiser', { rest: bruiserGrin, idle: bruiserIdle, dazed: bruiserOuch }],
  ['dribbler', { rest: dribblerGrin, idle: dribblerIdle, dazed: dribblerOuch }],
  ['biker', { rest: bikerGrin, idle: bikerIdle, dazed: bikerOuch }],
  ['black-belt', { rest: blackBeltGrin, idle: blackBeltIdle, dazed: blackBeltOuch }],
  ['gorilla', { rest: gorillaGrin, idle: gorillaIdle, dazed: gorillaOuch }],
  ['bulldog', MASCOT],
  ['cat', { rest: catGrin, idle: catIdle, dazed: catOuch }],
  ['cat-lady', { rest: catLadyGrin, idle: catLadyIdle, dazed: catLadyOuch }],
  ['pimp', { rest: pimpGrin, idle: pimpIdle, dazed: pimpOuch }],
  ['street-girl', { rest: streetGirlGrin, idle: streetGirlIdle, dazed: streetGirlOuch }],
  ['old-man', { rest: oldManGrin, idle: oldManIdle, dazed: oldManOuch }],
  ['businessman', { rest: businessmanGrin, idle: businessmanIdle, dazed: businessmanOuch }],
]);

const BLINK_PERIOD = simulationSteps(BLINK_INTERVAL_MS);
const BLINK_DURATION = simulationSteps(BLINK_MS);
const PANT_DURATION = simulationSteps(PANT_MS);
const HIT_DURATION = simulationSteps(RECOIL_MS);
const FLASH_DURATION = simulationSteps(FLASH_MS);

interface Jaw {
  health: number | undefined;
  recoil: number;
  /** Knocked-out teeth on their way down. They outlive the bar they came from. */
  loose: FallingTooth[];
}

// One drawing per quarter turn.
const LOOSE_TEETH: readonly Image[] = [toothA, toothB, toothC, toothD];
const LOOSE_FANGS: readonly Image[] = [fangA, fangB, fangC, fangD];

interface PlayerPanel {
  labelled?: boolean;
  score?: number;
  lives?: number;
  stage?: number;
  endless?: boolean;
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
  let playerPanel: PlayerPanel = {};
  let leaderScore: number | undefined;
  let labelsVisible = false;
  let leaderInitials = 'TOP';
  const player: Jaw = { health: undefined, recoil: 0, loose: [] };
  const enemy: Jaw = { health: undefined, recoil: 0, loose: [] };
  let lastOpponent: Unit | undefined;
  let mugshot = MASCOT;
  let animationFrame = 0;
  let clock = ' '.repeat(CLOCK_DIGITS);
  let warningFrame = 0;

  return {
    reset() {
      labelsVisible = true;
      playerPanel = {};
      leaderScore = undefined;
      player.health = undefined;
      enemy.health = undefined;
      mugshot = MASCOT;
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
      player.loose = fallingOn(player.loose);
      enemy.loose = fallingOn(enemy.loose);
      warningFrame = seconds < LOW_TIME_SECONDS ? (warningFrame % (2 * FLASH_DURATION)) + 1 : 0;
    },
    showPlayerLabel() {
      rest();
      playerPanel.labelled = true;
    },
    showPlayer(values) {
      validateObject(values, 'values');

      const { score, lives, stage, endless } = values;

      if (score !== undefined) {
        validateInteger(score, 'score');
      }

      if (lives !== undefined) {
        validateInteger(lives, 'lives', 0, LIFE_SLOTS);
      }

      if (stage !== undefined) {
        validateInteger(stage, 'stage');
      }

      if (endless !== undefined) {
        validateBoolean(endless, 'endless');
      }

      Object.assign(playerPanel, values);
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

      leaderScore = score;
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
      showMugshot(opponent);
      lastOpponent = opponent;
    },
    draw,
  };

  function rest(): void {
    warningFrame = 0;
    animationFrame = 0;
    player.recoil = 0;
    enemy.recoil = 0;
    player.loose = [];
    enemy.loose = [];
    lastOpponent = undefined;
  }

  function showMugshot(opponent: Unit | undefined): void {
    const role = opponent?.state.role;

    // A departing fighter loses the role before the bar does. Keep that face until it goes.
    if (opponent === undefined || role !== undefined || opponent !== lastOpponent) {
      mugshot = MUGSHOTS.get(role ?? '') ?? MASCOT;
    }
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
    const playerLeft = 10;
    const leaderLeft = 73.75;
    const headerWidth = PLAYER_LABEL.length * column;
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

    function drawPlayer(): void {
      const { labelled, lives, score, stage, endless } = playerPanel;

      if (labelled) {
        label(PLAYER_LABEL, playerLeft, headerLine, cyan);
      }

      if (stage !== undefined) {
        label(formatCounter(stage, STAGE_DIGITS), playerLeft + headerWidth, headerLine, highlight);
      }

      if (score !== undefined) {
        label(formatCounter(score, SCORE_DIGITS), playerLeft, scoreLine, highlight);
      }

      if (endless) {
        // The seven shorts that fill the row are a little narrower than these words.
        surface.draw(playerLeft, livesLine, font, ENDLESS_LABEL, {
          width: LIFE_SLOTS * column,
          height,
          color: text,
        });
      } else if (lives !== undefined && lives > 0) {
        ok(Number.isInteger(lives) && lives <= LIFE_SLOTS);

        for (let i = 0; i < lives; i++) {
          piece(life, playerLeft + i * column, livesLine);
        }
      }
    }

    // The leading score to beat, with a sausage where the player's panel has spare lives.
    function drawLeader(): void {
      if (leaderScore === undefined) {
        return;
      }

      const initials = leaderInitials.slice(0, INITIALS);
      const sausageLeft = 80;

      label(`HI  ${initials}`, leaderLeft, headerLine, text);
      label(formatCounter(leaderScore, SCORE_DIGITS), leaderLeft, scoreLine, highlight);
      surface.draw(sausageLeft, livesLine, artwork(sausage), { width: 8.75, height });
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
    drawPlayer();
    drawLeader();

    if (labelsVisible) {
      const width = 8.75;
      const right = 100 - width;
      const blinking = animationFrame % BLINK_PERIOD >= BLINK_PERIOD - BLINK_DURATION;
      const panting = Math.floor(animationFrame / PANT_DURATION) % 2 === 1;
      const hero = player.recoil ? ouch : blinking ? blink : grin;
      const gagging = mugshot.panting
        ? panting
        : animationFrame % GAG_PERIOD >= GAG_PERIOD - GAG_DURATION;
      const foe = enemy.recoil ? mugshot.dazed : gagging ? mugshot.idle : mugshot.rest;

      surface.draw(0, 0, artwork(hero), { width, height: HUD_HEIGHT });
      surface.draw(right, 0, artwork(foe), { width, height: HUD_HEIGHT });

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
    // Loose teeth come last: they fly over the panel and drop into the street.
    drawLooseTeeth(scoreLine, player, LOOSE_TEETH);
    drawLooseTeeth(livesLine, enemy, LOOSE_FANGS);

    function drawLooseTeeth(top: number, { loose }: Jaw, turns: readonly Image[]): void {
      for (const tooth of loose) {
        const { x, y, turn } = toothFlight(tooth);
        const picture = turns[turn];

        ok(picture);
        piece(picture, barStart + tooth.slot * column + x * NATIVE_X, top + y * NATIVE_Y);
      }
    }
  }
}

/** Only a lost visible tooth starts a reaction. A hidden or replenished bar clears it. */
function updateJaw(jaw: Jaw, value: number | undefined, sameFighter: boolean): void {
  const next = value === undefined ? undefined : Math.min(STAMINA_SEGMENTS, Math.max(0, value));

  if (!sameFighter || jaw.health === undefined || next === undefined || next > jaw.health) {
    jaw.recoil = 0;
  } else if (next < jaw.health) {
    jaw.recoil = HIT_DURATION;

    for (let slot = next; slot < jaw.health; slot++) {
      jaw.loose.push({ slot, age: 0 });
    }
  }

  jaw.health = next;
}
