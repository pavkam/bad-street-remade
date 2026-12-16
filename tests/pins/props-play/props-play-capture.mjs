import { selectorOfCue } from '../../adapters/recorded/cue-numbers.mjs';
// Serves props-play.json: the bomb, the heart and the granny's purse as the game plays them, update by
// update: the scalper's real drop, the player's real forward throw (down and attack) and the granny's real
// throw, each with the positions, pose, sounds, score and health it shows. Recorded on 948b6ea, before
// the thrown objects were split into one class each, so the split is held to what was played before it.
import { buttonsOf } from '../../adapters/buttons.mjs';
import { kindNumber } from '../../adapters/recorded/kind-numbers.mjs';
import { SpawnPreset } from '../../../dist/game/entities/spawn-presets.js';
import { EntityKind } from '../../../dist/game/entities/kinds.js';
import { startCast } from '../../adapters/play-stage.mjs';

const BUTTONS = { up: 1, down: 2, left: 4, right: 8, attack: 16 };
const PROPS = [EntityKind.Bomb, EntityKind.FlyingHeart, EntityKind.GrannyPurse];

/** A roll that always takes the low branch, and one that always takes the high branch. */
const LOW = () => 0;
const HIGH = (limit) => limit - 1;

function poseName(entity) {
  return entity.selectedPose === undefined || entity.selectedPose === null
    ? '-'
    : entity.selectedPose.image.split('/').pop().replace('.bmp', '');
}

/** One update's row: the thrown object (if any), the player, the score and the sound being played. */
function row(stage) {
  const prop = stage.entities.find((entity, slot) => slot > 0 && PROPS.includes(entity.role));
  const { player } = stage;
  const thing =
    prop === undefined
      ? '-'
      : `${kindNumber(prop.role)}@${String(prop.x)},${String(prop.y)} ${poseName(prop)} m${String(prop.actionMode)}`;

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
    stage.game.purse.current.progress = purseProgress;
    stage.game.purse.current.lastSeen = purseProgress;
  }

  stage.services.controls.readHeldButtons = () => buttonsOf(held);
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

const SCALPER = { preset: SpawnPreset.Scalper, x: 150 };
const GRANNY = { preset: SpawnPreset.GrannyFromRight, x: 300, playerX: 100 };
const FORWARD_THROW = BUTTONS.down | BUTTONS.attack;

const GRAB_AT = [8, 24, 50];
const HOLD_LEFT = [[0, 3, BUTTONS.left]];

/**
 * The scenarios, by name; every one is played through the game's own launch and the game's own hit:
 * the scalper's bomb with the player near and far and facing either way, the player's forward throw at
 * three moments of the fuse, the scalper's heart picked up and left alone, the granny's purse hitting
 * and missing.
 */
export const SCENARIOS = {};

for (const playerX of [20, 100, 200, 300]) {
  for (const [facing, holds] of [
    ['right', []],
    ['left', HOLD_LEFT],
  ]) {
    SCENARIOS[`bomb blasts with the player at ${String(playerX)} facing ${facing}`] = {
      ...SCALPER,
      playerX,
      roll: LOW,
      updates: 90,
      holds,
    };
  }
}

for (const at of GRAB_AT) {
  SCENARIOS[`bomb grabbed by the forward throw at update ${String(at)}`] = {
    ...SCALPER,
    playerX: 100,
    roll: LOW,
    updates: 130,
    holds: [[at, at + 12, FORWARD_THROW]],
  };
}

SCENARIOS['heart picked up'] = { ...SCALPER, playerX: 100, roll: HIGH, updates: 80, health: 5 };
SCENARIOS['heart nobody picks up'] = {
  ...SCALPER,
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
