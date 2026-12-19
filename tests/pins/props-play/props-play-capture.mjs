import { recordedPicture } from '../../adapters/recorded/sprites.mjs';
import { purseProgress as purse } from '../../../dist/units/enemies/granny.js';
import { selectorOfCue } from '../../adapters/recorded/cue-numbers.mjs';
// Serves props-play.json: the bomb, the heart and the granny's purse as the game plays them, update by
// update: Shorty's real drop, the player's real forward throw (down and attack) and the granny's real
// throw, each with the positions, pose, sounds, score and health it shows. First taken on 948b6ea, before
// the thrown objects were split into one class each. The sound is still the cue's recorded number.
import { holdButtons } from '../../adapters/buttons.mjs';
import { UnitKind } from '../../adapters/recorded/kinds.mjs';
import { startCast } from '../../adapters/play-stage.mjs';

const BUTTONS = { up: 1, down: 2, left: 4, right: 8, attack: 16 };
const PROPS = [UnitKind.Bomb, UnitKind.FlyingHeart, UnitKind.GrannyPurse];

/** A roll that always takes the low branch, and one that always takes the high branch. */
const LOW = () => 0;
const HIGH = (limit) => limit - 1;

function poseName(entity) {
  return entity.selectedPose === undefined || entity.selectedPose === null
    ? '-'
    : recordedPicture(entity.selectedPose.image).split('/').pop();
}

/** One update's row: the thrown object (if any), the player, the score and the sound being played. */
function row(stage) {
  const { player } = stage;
  const prop = stage.states.find((entity) => entity !== player && PROPS.includes(entity.role));
  const thing =
    prop === undefined
      ? '-'
      : `${prop.role}@${String(prop.x)},${String(prop.y)} ${poseName(prop)} m${String(prop.actionMode)}`;

  return [
    thing,
    `P@${String(player.x)},${String(player.y)} ${poseName(player)} h${String(player.health)}`,
    String(stage.game.session.active.score).padStart(6, '0'),
    selectorOfCue(stage.game.audio.playing),
  ].join(' | ');
}

/**
 * Plays `updates` updates. `holds` lists [from, to, buttons]: the player holds the buttons in that range;
 * `health` sets the player's health at the start (to see a heart restore it).
 */
function play({ preset, x, playerX, roll, updates, holds = [], health, purseProgress }) {
  const stage = startCast({ cast: [{ preset, x }], playerX, random: roll });
  let held = 0;

  if (health !== undefined) {
    stage.player.health = health;
  }

  if (purseProgress !== undefined) {
    stage.game.session.active.unitProgress(purse).progress = purseProgress;
    stage.game.session.active.unitProgress(purse).lastSeen = purseProgress;
  }

  holdButtons(stage.game, () => held);
  const rows = [];

  for (let update = 0; update < updates; update++) {
    held = holds.reduce(
      (buttons, [from, to, pressed]) => (update >= from && update < to ? pressed : buttons),
      0,
    );
    stage.update();
    rows.push(`${String(update)} | ${row(stage)}`);
  }

  return rows;
}

const SHORTY = { preset: 'shorty', x: 150 };
const GRANNY = { preset: 'granny-from-right', x: 300, playerX: 100 };
const FORWARD_THROW = BUTTONS.down | BUTTONS.attack;

const GRAB_AT = [8, 24, 50];
const HOLD_LEFT = [[0, 3, BUTTONS.left]];

/**
 * The scenarios, by name; every one is played through the game's own launch and the game's own hit:
 * Shorty's bomb with the player near and far and facing either way, the player's forward throw at
 * three moments of the fuse, Shorty's heart picked up and left alone, the granny's purse hitting
 * and missing.
 */
export const SCENARIOS = {};

for (const playerX of [20, 100, 200, 300]) {
  for (const [facing, holds] of [
    ['right', []],
    ['left', HOLD_LEFT],
  ]) {
    SCENARIOS[`bomb blasts with the player at ${String(playerX)} facing ${facing}`] = {
      ...SHORTY,
      playerX,
      roll: LOW,
      updates: 90,
      holds,
    };
  }
}

for (const at of GRAB_AT) {
  SCENARIOS[`bomb grabbed by the forward throw at update ${String(at)}`] = {
    ...SHORTY,
    playerX: 100,
    roll: LOW,
    updates: 130,
    holds: [[at, at + 12, FORWARD_THROW]],
  };
}

SCENARIOS['heart picked up'] = { ...SHORTY, playerX: 100, roll: HIGH, updates: 80, health: 5 };
SCENARIOS['heart nobody picks up'] = {
  ...SHORTY,
  playerX: 260,
  roll: HIGH,
  updates: 170,
  health: 5,
};
SCENARIOS['purse hits'] = { ...GRANNY, roll: HIGH, updates: 60, purseProgress: 24 };
SCENARIOS['purse misses'] = {
  ...GRANNY,
  roll: HIGH,
  updates: 50,
  purseProgress: 24,
  holds: [[18, 32, BUTTONS.up]],
};

export function captureProps() {
  return Object.fromEntries(
    Object.entries(SCENARIOS).map(([name, scenario]) => [name, play(scenario)]),
  );
}
