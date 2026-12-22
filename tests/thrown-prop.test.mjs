import assert from 'node:assert/strict';
import test from 'node:test';
import artwork from '../dist/compiled-artwork.js';
import { artUnits, STREET_ROW, WorldView } from '../dist/geometry.js';
import { simulationSteps } from '../dist/timing.js';
import { SpawnBehavior } from '../dist/units/action.js';
import { unitPoses } from '../dist/units/families.js';
import { step } from '../dist/units/shared/frames.js';
import { startCast } from './adapters/play-stage.mjs';

// What each of them throws or drops, the move that does it (none: his own approach), what the dice say,
// and the picture in which the thrower still holds it as it is let go, if there is one.
const launches = [
  { preset: 'dribbler', kind: 'basketball', dice: 0 },
  {
    preset: 'granny-from-right',
    kind: 'granny-purse',
    move: 'projectileAttack',
    dice: 0,
    heldIn: 'granny/purse-swing-back',
  },
  { preset: 'gorilla', kind: 'banana', move: 'jumpAttack', dice: 0 },
  { preset: 'shorty', kind: 'bomb', dice: 0 },
  { preset: 'shorty', kind: 'flying-heart', dice: 0.99 },
];

/** One turn in the order of the game: the picture is taken once everyone has moved, before the next actions. */
function turn(stage, picture) {
  const { units } = stage.game.playfield;

  stage.motion.update();
  picture();
  units.advanceAnimations();
  units.showSelectedPoses();
  units.unitsMovedSincePicture = true;
  units.prepareActions();
}

/** The most units a thrown thing may be drawn away from its last place after one update. */
const FASTEST_STEP = 24;
const FASTEST_FALL = 18;

for (const { preset, kind, move, dice, heldIn } of launches) {
  test(`the ${kind} is in sight as soon as it has left the hand, and moves on from there`, () => {
    const stage = startCast({
      playerX: 60,
      cast: [{ preset, x: 200 }],
      random: (limit) => Math.floor(dice * limit),
    });
    const { units } = stage.game.playfield;
    const thrower = units.present()[1];
    const updates = [];

    if (move) {
      thrower.beginBehavior({ create: () => thrower[move]() });
    }

    for (let i = 0; i < simulationSteps(6000) && updates.length < 5; i++) {
      turn(stage, () => {
        if (stage.present(kind)) {
          updates.push({
            thrower: thrower.sprite().image,
            prop: units.unitOf(stage.first(kind)).sprite(),
          });
        }
      });
    }

    assert.equal(updates.length, 5, `the ${preset} let go of a ${kind}`);

    if (heldIn) {
      const [release] = updates.splice(0, 1);

      assert.equal(release.thrower, heldIn);
      assert.equal(release.prop, undefined, 'it is not in the hand and in the air at once');
    }

    assert.ok(updates[0].prop?.image, 'it is in sight at once');

    for (const [i, { prop }] of updates.entries()) {
      const last = updates[Math.max(0, i - 1)].prop;
      const step = Math.abs(prop.left - last.left);
      const fall = Math.abs(prop.bottom - last.bottom);

      assert.equal(prop.verticalScale, last.verticalScale, `its size in update ${i}`);
      assert.ok(step <= FASTEST_STEP, `it moved ${step} units along in update ${i}`);
      assert.ok(fall <= FASTEST_FALL, `it moved ${fall} units up or down in update ${i}`);
    }
  });
}

for (const rate of [0, 1, 2, 3]) {
  test(`a ball thrown at falling rate ${rate} rolls along the street until it is out of the picture`, () => {
    const stage = startCast({
      playerX: 28,
      cast: [{ preset: 'dribbler', x: 270 }],
      random: () => rate,
    });
    const { units } = stage.game.playfield;
    const [hero, thrower] = units.present();
    const drawn = [];

    // A ball is no match for one who stands: it rolls past his boots.
    hero.beginBehavior({
      *create() {
        for (;;) {
          yield hero.presentFrame({ ...step(unitPoses.player.poses.FightingStance), stop: true });
        }
      },
    });
    thrower.launch({
      kind: 'basketball',
      behavior: SpawnBehavior.Default,
      xOffset: 48,
      yOffset: 41,
      inheritFacing: true,
    });
    units.prepareActions();

    do {
      turn(stage, () => {
        const ball = units.unitOf(stage.first('basketball')).sprite();
        const { height } = artwork.sprites.get(ball.image);

        drawn.push({ left: ball.left, foot: ball.top + artUnits(height, ball.verticalScale) });
      });
    } while (stage.present('basketball') && drawn.length < 40);

    const last = drawn.at(-1);

    assert.equal(Math.max(...drawn.map(({ foot }) => foot)), STREET_ROW, 'it lies on the street');
    assert.equal(last.foot, STREET_ROW, 'it stays there');
    assert.ok(
      last.left > WorldView.left + WorldView.width || last.left + 16 <= WorldView.left,
      `it goes at ${last.left}`,
    );
  });
}

/** A street clear waits no longer than this for a banana that has missed. */
const SPENT_MS = 1000;

for (const rate of [0, 1, 2, 3]) {
  test(`a banana thrown at falling rate ${rate} slides to a stop on the street and tumbles off below the picture`, () => {
    const stage = startCast({
      playerX: 28,
      cast: [{ preset: 'gorilla', x: 280 }],
      random: () => rate,
    });
    const { units } = stage.game.playfield;
    const thrower = units.present()[1];
    const { health } = stage.player;
    const drawn = [];

    thrower.launch({
      kind: 'banana',
      behavior: SpawnBehavior.Default,
      xOffset: 24,
      yOffset: 90,
      inheritFacing: true,
    });
    units.prepareActions();

    do {
      turn(stage, () => {
        const banana = units.unitOf(stage.first('banana')).sprite();
        const { height } = artwork.sprites.get(banana.image);

        drawn.push({
          // In the air it is drawn the other way round in every update, so its left edge swings.
          x: banana.x,
          top: banana.top,
          foot: banana.top + artUnits(height, banana.verticalScale),
        });
      });
    } while (stage.present('banana') && drawn.length < 80);

    // Its drawing ends a unit above its lowest row.
    const onStreet = ({ foot }) => Math.abs(foot - STREET_ROW) <= 1;
    const landed = drawn.findIndex(onStreet);

    assert.ok(landed > 0, 'it lands on the street');

    const spent = drawn.slice(landed);
    const lying = spent.findIndex((picture) => !onStreet(picture));
    const slide = spent.slice(0, lying).map(({ x }, i) => Math.abs(x - drawn[landed + i - 1].x));

    assert.ok(lying >= simulationSteps(222), `it lies there for ${lying} updates`);
    assert.ok(slide.at(-1) <= 3, `it still moves ${slide.at(-1)} units as it comes to rest`);

    for (let i = 1; i < slide.length; i++) {
      assert.ok(slide[i] <= slide[i - 1], `it speeds up again: ${slide.join(', ')}`);
    }

    assert.ok(
      spent.at(-1).top >= WorldView.top + WorldView.height,
      `it is gone with its top at ${spent.at(-1).top}`,
    );
    assert.ok(spent.length <= simulationSteps(SPENT_MS), `it stays for ${spent.length} updates`);
    assert.equal(stage.player.health, health);
  });
}

/** The most units a bubble drifts up in one update. */
const DRIFT = 2;

for (const [picture, behavior] of [
  ['granny/bubble-brute', SpawnBehavior.Default],
  ['granny/bubble-exclamation', SpawnBehavior.ExclamationBubble],
  ['bulldog/bubble-nice-dog', SpawnBehavior.NiceDogBubble],
  ['old-man/bubble-damn-kids', SpawnBehavior.DamnKidsBubble],
  ['cat/bubble-good-kitty', SpawnBehavior.GoodKittyBubble],
  ['cat-lady/bubble-here-kitty', SpawnBehavior.HereKittyBubble],
  ['pimp/bubble-candy', SpawnBehavior.GirlNameBubble],
]) {
  test(`${picture} comes up over the street with its own words from the first`, () => {
    const stage = startCast({ playerX: 100, cast: [{ preset: 'granny-from-right', x: 200 }] });
    const { units } = stage.game.playfield;
    const speaker = units.present()[1];
    const drawn = [];

    speaker.launch({
      kind: 'speech-bubble',
      behavior,
      xOffset: 0,
      yOffset: -1,
      inheritFacing: false,
    });
    units.prepareActions();

    for (let i = 0; i < 4; i++) {
      turn(stage, () => {
        const bubble = units.unitOf(stage.first('speech-bubble')).sprite();

        if (bubble) {
          drawn.push(bubble);
        }
      });
    }

    assert.ok(drawn.length >= 3, 'it is in sight');

    for (const [i, bubble] of drawn.entries()) {
      const last = drawn[Math.max(0, i - 1)];

      assert.equal(bubble.image, picture);
      assert.ok(
        Math.abs(bubble.top - last.top) <= DRIFT,
        `it jumped from ${last.top} to ${bubble.top}`,
      );
      assert.equal(bubble.left, last.left);
    }
  });
}

test('a bomb bursts with the bang and is not seen whole again', () => {
  const stage = startCast({ playerX: 60, cast: [{ preset: 'shorty', x: 200 }] });
  const { camera, units } = stage.game.playfield;
  const drawn = [];

  for (let i = 0; i < simulationSteps(9000); i++) {
    // The bang asks for a shake, which shows in the next picture.
    const bang = camera.shakeRequested;

    turn(stage, () => {
      if (bang && stage.present('bomb')) {
        drawn.push(units.unitOf(stage.first('bomb')).sprite().image);
      }
    });
  }

  assert.deepEqual(drawn, Array(simulationSteps(278)).fill('shorty/bomb-explosion'));
});
