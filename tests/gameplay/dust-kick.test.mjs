import assert from 'node:assert/strict';
import test from 'node:test';
import { unitKinds } from '../adapters/shipped.mjs';
import { Facing } from '../../dist/units/facing.js';
import { step } from '../../dist/units/shared/frames.js';
import { startCast } from '../adapters/play-stage.mjs';

/** The Strip, where Back and Attack kicks dirt. */
const STRIP = 11;
const PLAYER_X = 96;

/** The player kicks dirt `kicks` times at a cast standing still; the score after each kick. */
function kickAt(cast, kicks = 1) {
  const stage = startCast({
    cast: cast.map(({ preset, distance }) => ({ preset, x: PLAYER_X + distance })),
    playerX: PLAYER_X,
    streetIndex: STRIP,
  });
  const units = stage.game.playfield.units.present().slice(1);

  for (const unit of units) {
    const pose = unitKinds[unit.state.role].poses.poses.WalkLongStride;

    unit.appearAt({ x: unit.state.x, y: unit.state.y, facing: Facing.Left });
    unit.beginBehavior({
      *create() {
        for (;;) {
          yield unit.presentFrame(step(pose, { stop: true }));
        }
      },
    });
  }

  stage.update(3);

  const scores = [];

  for (let kick = 0; kick < kicks; kick++) {
    stage.game.keyboard.heldButtons = () => new Set(['attack', 'right']);
    stage.update(8);
    stage.game.keyboard.heldButtons = () => new Set();
    stage.update(10);
    scores.push(stage.game.session.active.score);
  }

  return { stage, scores, poses: units.map((unit) => unit.state.shownPose?.image) };
}

const dust = unitKinds.player.hits.dustKick;

test('dirt in the eyes stops a thug for more than a second and costs him nothing', () => {
  const stage = startCast({ cast: [{ preset: 'thug-from-right', x: 180 }] });
  const [player, thug] = stage.game.playfield.units.present();

  stage.update(6);

  const health = thug.state.health;

  thug.receiveHit(player, dust);
  stage.update(2);

  const stoppedAt = thug.state.x;

  // A second later he has not moved, and the player has not been touched.
  stage.update(18);
  assert.equal(thug.state.x, stoppedAt);
  assert.equal(thug.state.health, health);
  assert.equal(stage.game.session.active.score, 10);

  // Then he sees again and comes on.
  assert.notEqual(
    stage.until(() => thug.state.x !== stoppedAt, 60),
    null,
  );
});

test('a blinded thug can be struck: the blow is answered as usual', () => {
  const stage = startCast({ cast: [{ preset: 'thug-from-right', x: 140 }] });
  const [player, thug] = stage.game.playfield.units.present();

  stage.update(6);
  thug.receiveHit(player, dust);
  stage.update(6);

  const health = thug.state.health;

  thug.receiveHit(player, unitKinds.player.hits.slap);
  stage.update(4);
  assert.equal(thug.state.health, health - 1);
});

test('the kicked dirt reaches a standing thug from 20 to 116 units away, and no farther', () => {
  const reached = [];

  for (let distance = 12; distance <= 200; distance += 4) {
    if (kickAt([{ preset: 'thug-from-right', distance }]).scores[0] === 10) {
      reached.push(distance);
    }
  }

  assert.equal(reached[0], 20);
  assert.equal(reached.at(-1), 116);
  assert.equal(reached.length, (116 - 20) / 4 + 1, 'and everywhere between');
});

test('dirt works on a fighter once: a second and third handful do nothing and score nothing', () => {
  assert.deepEqual(kickAt([{ preset: 'thug-from-right', distance: 60 }], 3).scores, [10, 10, 10]);
});

for (const bystander of ['old-man-from-right', 'cat-lady-from-right']) {
  test(`dirt passes ${bystander} by and lands on the thug, whoever came last`, () => {
    for (const cast of [
      [
        { preset: bystander, distance: 110 },
        { preset: 'thug-from-right', distance: 50 },
      ],
      [
        { preset: 'thug-from-right', distance: 50 },
        { preset: bystander, distance: 110 },
      ],
    ]) {
      const { scores, poses } = kickAt(cast);
      const thug = cast.findIndex(({ preset }) => preset === 'thug-from-right');

      assert.deepEqual(scores, [10]);
      assert.match(poses[thug], /thug\/recoil/);
      assert.match(poses[1 - thug], /walk-long-stride/, 'the bystander does not blink');
    }
  });

  test(`dirt kicked at ${bystander} alone is no hand laid on them`, () => {
    const { stage, scores } = kickAt([{ preset: bystander, distance: 60 }]);
    const kind = bystander.replace('-from-right', '');

    assert.deepEqual(scores, [0]);
    stage.timeout(kind);
    assert.notEqual(
      stage.until(() => !stage.present(kind)),
      null,
    );
    assert.equal(stage.game.session.active.score, 500, 'the bonus for leaving them in peace');
  });
}

test('kicked dirt is nothing to the cat, the dog or a biker, whatever they are doing', () => {
  for (const preset of ['cat', 'bulldog', 'biker']) {
    const stage = startCast({ cast: [{ preset, x: 160 }] });
    const unit = stage.game.playfield.units.present()[1];

    // A strike lands only on a unit that answers its impact.
    for (let turn = 0; turn < 40; turn++) {
      assert.equal(unit.answerToImpact(dust.impact), undefined, `${preset} at update ${turn}`);
      stage.update();

      if (!stage.present(preset)) {
        break;
      }
    }

    assert.equal(stage.game.session.active.score, 0, preset);
  }
});

test('dirt kicked through a leaping cat and its lady leaves both untouched: catching it still pays', () => {
  const stage = startCast({
    cast: [
      { preset: 'cat-lady-from-right', x: 300 },
      { preset: 'cat', x: 240 },
    ],
    streetIndex: STRIP,
  });
  const [player, , cat] = stage.game.playfield.units.present();
  let kicked = 0;

  // Kick while the cat runs up and leaps, again and again.
  // It ends on his face, where no button is any use: the kicks before that are the ones that count.
  for (let kick = 0; kick < 12 && !player.state.shownPose?.image?.includes('cat-on-face'); kick++) {
    stage.game.keyboard.heldButtons = () => new Set(['attack', 'right']);

    for (let turn = 0; turn < 8; turn++) {
      stage.update();
      kicked += Number(player.state.shownPose?.image?.includes('dust-kick') ?? false);
    }

    stage.game.keyboard.heldButtons = () => new Set();
    stage.update(10);
  }

  assert.ok(kicked > 0, 'the kick was thrown');
  assert.equal(stage.game.session.active.score, 0, 'no dirt landed on either');
  cat.whenGrabbed(player);
  assert.equal(stage.game.session.active.score, 1000, 'the cat was never touched');
  stage.until(() => !stage.present('cat-lady'), 900);
  assert.equal(stage.game.session.active.score, 1500, 'nor was its lady');
});
