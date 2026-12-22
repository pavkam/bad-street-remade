import assert from 'node:assert/strict';
import test from 'node:test';
import { simulationSteps } from '../../dist/timing.js';
import { hit } from '../../dist/units/hit.js';
import { Impact } from '../../dist/units/impact.js';
import { startCast } from '../adapters/play-stage.mjs';

// The attack tests exercise contact. Here a single delivered blow isolates the
// victim's recovery with the attacker idle, including the end of a released hold.
// Each row gives the impact, recovery in ms, health lost, points and a key pose.
const thug = [
  [Impact.Linked, 944, 1, 225, 'knockback-seated'],
  [Impact.Airborne, 722, 2, 220, 'knockback-seated'],
  [Impact.Lift, 3333, 2, 425, 'slam-head-only'],
  [Impact.Combination, 167, 1, 25, 'recoil-knee-raised'],
  [Impact.Light, 444, 1, 25, 'knockback-seated'],
  [Impact.Stagger, 722, 2, 150, 'flinch-knife-at-hip'],
  [Impact.Knockback, 722, 0, 0, 'knockdown-face-down'],
  [Impact.Forward, 444, 2, 350, 'knockback-seated'],
  [Impact.Upper, 500, 2, 150, 'knockback-seated'],
  [Impact.HeldStrike, 222, 0, 0, 'recoil-knee-raised'],
  [Impact.Low, 611, 2, 175, 'knockback-seated'],
  [Impact.Transform, 444, 0, 0, 'limb-out-left'],
];
const player = [
  [Impact.Knockdown, 1333, 5, 0, 'knockdown-face-down'],
  [Impact.Linked, 3389, 5, 0, 'knockdown-face-down'],
  [Impact.Lift, 1278, 2, 0, 'turn-back-to-camera'],
  [Impact.Combination, 278, 2, 0, 'knockback-leaning'],
];
const bruiser = [
  [Impact.Lift, 1056, 0, 0, 'belly-charge-impact'],
  [Impact.Transform, 833, 0, 0, 'belly-charge-impact'],
];

function deliver(stage, target, impact) {
  const [hero, opponent] = stage.game.playfield.units.present();
  const victim = target === 'player' ? hero : opponent;
  const attacker = target === 'player' ? opponent : hero;

  victim.receiveHit(attacker, hit(impact, { height: 32, near: 0, far: 32, damage: 2 }));

  return victim;
}

for (const [target, reactions] of [
  ['thug-from-right', thug],
  ['player', player],
  ['bruiser', bruiser],
]) {
  for (const [impact, duration, damage, points, pose] of reactions) {
    test(`${target} recovers from ${impact} after ${duration} ms`, () => {
      const preset = target === 'player' ? 'thug-from-right' : target;
      const stage = startCast({
        cast: [{ preset, x: 208 }],
        playerX: 92,
        random: (limit) => limit - 1,
      });
      const actor = deliver(stage, target, impact);
      const { health, standing } = actor.state;
      const shown = new Set();

      stage.update();
      const reaction = actor.control.lastSelection;

      while (
        actor.control.lastSelection === reaction &&
        stage.updates <= simulationSteps(duration)
      ) {
        shown.add(actor.state.shownPose.image?.split('/').at(-1));
        stage.update();
      }

      assert.equal(stage.updates, simulationSteps(duration));
      assert.ok(shown.has(pose), `expected ${pose}, saw ${[...shown].join(', ')}`);
      assert.equal(health - actor.state.health, damage);
      assert.equal(stage.game.session.active.score, points);
      assert.equal(actor.removed, false);
      assert.deepEqual(actor.state.standing, standing);

      if (target === 'bruiser') {
        assert.equal(
          stage.game.playfield.camera.shakeRequested,
          true,
          'the heavy victim breaks free',
        );
      }
    });
  }
}

for (const [preset, held, head] of [
  ['thug-from-right', 'thug/recoil-knee-raised', 'thug/slam-head-only'],
  ['granny-from-right', 'granny/recoil-hunched', 'granny/slam-head-only'],
  ['dribbler', 'dribbler/recoil-leaning-back', 'dribbler/slam-head-only'],
]) {
  test(`a slammed ${preset} goes from the hands onto his head without standing up between`, () => {
    const stage = startCast({ cast: [{ preset, x: 208 }], playerX: 92 });
    const victim = deliver(stage, preset, Impact.Lift);
    const shown = [];

    while (shown.at(-1) !== head && stage.updates < simulationSteps(3333)) {
      stage.update();
      shown.push(victim.state.shownPose.image);
    }

    assert.equal(shown.at(-1), head);
    assert.equal(shown.at(-2), held);
  });
}

for (const impact of [Impact.Knockdown, Impact.Linked, Impact.Combination]) {
  test(`a lethal ${impact} leaves the player down instead of restarting his attack`, () => {
    const stage = startCast({ cast: [{ preset: 'thug-from-right', x: 208 }] });

    stage.player.health = 1;
    const victim = deliver(stage, 'player', impact);
    const poses = new Set();
    const removed = stage.until(() => {
      poses.add(victim.state.shownPose.image);

      return victim.removed;
    }, simulationSteps(8000));

    assert.notEqual(removed, null);
    assert.ok(stage.player.health <= 0);
    assert.ok(poses.has('player/knockdown-face-down'));
    assert.equal(stage.game.playfield.playerPresent, false);
  });
}

test('a biker crashes, awards the bonus once and frees both places', () => {
  const stage = startCast({ cast: [{ preset: 'biker', x: 208 }], playerX: 92 });
  const rider = deliver(stage, 'biker', Impact.Light);
  const poses = new Set();
  const duration = stage.until(() => {
    poses.add(rider.state.shownPose.image);

    return rider.removed;
  });

  assert.equal(duration, simulationSteps(778));
  assert.ok(poses.has('biker/crash-arms-raised'));
  assert.ok(poses.has('biker/crash-leaning-back'));
  assert.equal(rider.state.health, 0);
  assert.equal(stage.game.playfield.units.countPlaced(), 0);
  stage.update(simulationSteps(1000));
  assert.equal(stage.game.session.active.score, 500);
});

// A bomb that goes off tells every fighter and becomes their partner, then leaves the street while its
// hold is still marked active. A fighter held down by the player's low grab at that moment must still get
// up once the grab ends. Otherwise it lies there for good and the street's guard fight never ends.
test('a fighter held down by a low grab gets up after the bomb that took over as its partner is gone', () => {
  const stage = startCast({
    cast: [
      { preset: 'thug-from-right', x: 136 },
      { preset: 'bomb', x: 230 },
    ],
    playerX: 96,
    random: (limit) => limit - 1,
  });
  const [, thug, bomb] = stage.game.playfield.units.present();
  const buttons = new Set(['attack', 'down']);

  stage.game.keyboard.heldButtons = () => buttons;
  stage.until(() => bomb.removed, simulationSteps(5000));
  assert.ok(bomb.removed, 'the bomb went off');
  assert.equal(thug.state.shownPose.image, 'thug/knockdown-face-down', 'held down while it fuses');
  buttons.clear();
  stage.update(simulationSteps(3000));
  assert.notEqual(
    thug.state.shownPose.image,
    'thug/knockdown-face-down',
    'got up after the release',
  );
  assert.equal(thug.state.health, 3);
});
