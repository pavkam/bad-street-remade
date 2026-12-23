import { DUSTED } from '../../dist/units/enemies/index.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { unitKinds } from '../adapters/shipped.mjs';
import { GameParameters } from '../../dist/parameters.js';
import { Facing } from '../../dist/units/facing.js';
import { step } from '../../dist/units/shared/frames.js';
import { startCast } from '../adapters/play-stage.mjs';

const FULL = GameParameters.player.maxHealth;
/** The Strip, where Forward kicks dirt; Bingo Avenue, where Up claps ears; Street Two, where Forward drives the knee. */
const STRIP = 11;
const BINGO = 12;
const STREET_TWO = 1;
/** Street One, where Up punches and Back is the spinning kick; Street Five, where Up is the flying kick. */
const STREET_ONE = 0;
const STREET_FIVE = 4;
const PLAYER_X = 96;

/** One enemy standing still in front of the player, who tries `keys` on it for half a second. */
function tryOn(kind, keys, { distance = 60, streetIndex = STRIP, turns = 30, preset = kind } = {}) {
  const stage = startCast({
    cast: [{ preset, x: PLAYER_X + distance }],
    playerX: PLAYER_X,
    streetIndex,
  });
  const unit = stage.game.playfield.units.present()[1];
  const pose = Object.values(unitKinds[kind].poses.poses)[0];
  const health = unit.state.health;
  let ball = false;
  /** What the first thing to hit the player cost him. He is left alone after it only in a test. */
  let teeth = 0;

  unit.appearAt({ x: unit.state.x, y: unit.state.y, facing: Facing.Left });
  unit.beginBehavior({
    *create() {
      for (;;) {
        yield unit.presentFrame(step(pose, { stop: true }));
      }
    },
  });
  stage.update(3);

  for (let turn = 0; turn < turns; turn++) {
    stage.game.keyboard.heldButtons = () => new Set(turn < 4 ? keys : []);
    stage.update();
    ball ||= stage.present('basketball');
    teeth ||= FULL - stage.player.health;
  }

  return {
    stage,
    ball,
    lost: health - unit.state.health,
    teeth,
    score: stage.game.session.active.score,
  };
}

for (const [move, keys, distance, streetIndex] of [
  ['the knee drive', ['attack', 'right'], 60, STREET_TWO],
  ['the ear clap', ['attack', 'up'], 60, BINGO],
  ['kicked dirt', ['attack', 'right'], 60, STRIP],
  ['dirt kicked from afar', ['attack', 'right'], 110, STRIP],
]) {
  test(`${move} does not reach the dribbler's head, and he puts the ball in the player's face`, () => {
    const { ball, lost, teeth, score } = tryOn('dribbler', keys, { distance, streetIndex });

    assert.equal(lost, 0, 'nothing happens to him');
    assert.equal(score, 0);
    assert.equal(ball, true, 'the ball leaves his hands');
    assert.equal(teeth, 2, 'and costs two teeth, half of a ball he throws on his own');
  });
}

test('a punch still lands on the dribbler, and earns no ball', () => {
  const { ball, lost, teeth } = tryOn('dribbler', ['attack', 'up'], {
    streetIndex: STREET_ONE,
    turns: 12,
  });

  assert.ok(lost > 0);
  assert.equal(ball, false);
  assert.equal(teeth, 0);
});

test('the same moves work on a thug, whose head is within reach', () => {
  assert.ok(
    tryOn('thug', ['attack', 'right'], { preset: 'thug-from-right', streetIndex: STREET_TWO })
      .lost > 0,
    'the knee drive',
  );
  assert.ok(
    tryOn('thug', ['attack', 'up'], { preset: 'thug-from-right', streetIndex: BINGO }).lost > 0,
    'the ear clap',
  );
  assert.equal(
    tryOn('thug', ['attack', 'right'], { preset: 'thug-from-right' }).score,
    10,
    'the dirt',
  );
});

test('dirt does not bother the gorilla', () => {
  const { stage, score, teeth } = tryOn('gorilla', ['attack', 'right'], { distance: 70 });

  assert.equal(score, 0);
  assert.equal(teeth, 0);
  assert.doesNotMatch(stage.first('gorilla').shownPose.image, /recoil/);

  // No reaction was chosen for it, so no cloud is drawn round his head either.
  const [, gorilla] = stage.game.playfield.units.present();
  const chosen = gorilla.control.lastSelection?.identity;

  assert.notEqual(chosen !== undefined && 'name' in chosen ? chosen.name : undefined, DUSTED);
});

/** The turns, counted from the cat's entrance, at which pressing `keys` keeps it off his face. */
function kickedOff(keys, streetIndex) {
  const turns = [];

  for (let press = 0; press < 30; press++) {
    const stage = startCast({ cast: [{ preset: 'cat', x: 240 }], streetIndex });
    const health = stage.first('cat').health;
    let onFace = false;
    let kicked = false;

    for (let turn = 0; turn < press + 12; turn++) {
      stage.game.keyboard.heldButtons = () =>
        new Set(turn >= press && turn < press + 4 ? keys : []);
      stage.update();
      onFace ||= stage.player.shownPose?.image?.startsWith('player/cat-on-face') === true;
      kicked ||= stage.present('cat') && stage.first('cat').health < health;
    }

    if (kicked && !onFace) {
      turns.push(press);
    }
  }

  return turns;
}

test('a spinning kick that is out when the cat leaps meets it, for about half a second of timing', () => {
  const turns = kickedOff(['attack', 'left'], STREET_ONE);

  assert.ok(turns.length >= 8, `it worked when pressed at turns ${turns.join(', ')}`);
  assert.equal(turns.at(-1) - turns[0] + 1, turns.length, 'one unbroken stretch of timing');
});

test('a flying kick meets the leaping cat too', () => {
  assert.ok(kickedOff(['attack', 'up'], STREET_FIVE).length >= 3);
});

test('a punch does not keep the cat off: only a leg held out does', () => {
  assert.ok(kickedOff(['attack', 'up'], STREET_ONE).length <= 6);
});

test('a kicked cat pays nothing when it is caught afterwards', () => {
  const stage = startCast({ cast: [{ preset: 'cat', x: 240 }], streetIndex: STREET_ONE });
  const health = stage.first('cat').health;

  for (let turn = 0; turn < 24; turn++) {
    stage.game.keyboard.heldButtons = () =>
      new Set(turn >= 12 && turn < 16 ? ['attack', 'left'] : []);
    stage.update();
  }

  assert.ok(stage.first('cat').health < health);
  assert.equal(stage.game.session.active.score, 0);
});
