import assert from 'node:assert/strict';
import test from 'node:test';
import { simulationSteps } from '../dist/timing.js';
import { Facing } from '../dist/units/facing.js';
import { step } from '../dist/units/shared/frames.js';
import {
  grab,
  headbutt,
  heldStrike,
  heldStrikeFinale,
  kneeDrive,
  slam,
  swing,
} from '../dist/sounds/index.js';
import { startCast } from './adapters/play-stage.mjs';
import { unitKinds, unitSpawns } from './adapters/shipped.mjs';

// No grab, swing or slam happens in silence.

/** What the player asks of the sound while holding a direction against a thug standing still. */
function heard(street, button, distance = 48) {
  const preset = Object.keys(unitSpawns).find((key) => unitSpawns[key].role === 'thug');
  const x = 96 + distance;
  const stage = startCast({ cast: [{ preset, x }], playerX: 96, streetIndex: street - 1 });
  const { game } = stage;
  const target = game.playfield.units.present()[1];
  const pose = unitKinds.thug.poses.poses.WalkLongStride;

  target.appearAt({ x, y: target.state.y, facing: Facing.Left });
  target.beginBehavior({
    *create() {
      for (;;) {
        yield target.presentFrame(step(pose, { stop: true }));
      }
    },
  });
  stage.update(simulationSteps(167));
  const buttons = new Set(['attack', button]);
  const asked = [];
  const play = game.audio.play;
  const stop = game.audio.stop;

  game.keyboard.heldButtons = () => buttons;
  game.audio.play = (sound, ...rest) => {
    asked.push(sound);
    play(sound, ...rest);
  };

  game.audio.stop = (sound) => {
    asked.push(['stop', sound]);
    stop(sound);
  };

  for (let count = 0; count < simulationSteps(1500); count++) {
    if (count === simulationSteps(600)) {
      buttons.clear();
    }

    stage.update();
  }

  return asked;
}

for (const [name, street, button, sounds] of [
  ['headbutt', 1, 'right', [grab, headbutt]],
  ['lowGrab', 1, 'down', [grab]],
  ['swingOpponent', 2, 'up', [grab, swing]],
  ['kneeDrive', 2, 'right', [grab, kneeDrive]],
  ['turningKnee', 3, 'right', [grab]],
  ['overheadThrow', 4, 'up', [grab, heldStrike, heldStrikeFinale]],
  ['piledriver', 5, 'right', [grab, slam]],
]) {
  test(`${name} is heard from the catch to the finish, and not on a miss`, () => {
    const asked = heard(street, button).filter((sound) => sounds.includes(sound));

    assert.deepEqual([...new Set(asked)], sounds);
    assert.ok(!heard(street, button, 140).includes(grab), 'nothing was caught');
  });
}

test('the spin of a hold ends before the throw is heard', () => {
  const asked = heard(4, 'up');
  const throwAt = asked.indexOf(heldStrikeFinale);

  assert.ok(
    asked.slice(0, throwAt).some((entry) => entry[0] === 'stop' && entry[1] === heldStrike),
  );
});
