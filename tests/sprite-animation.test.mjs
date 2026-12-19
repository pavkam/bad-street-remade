import assert from 'node:assert/strict';
import test from 'node:test';
import artwork from '../dist/compiled-artwork.js';
import { HUD_HEIGHT, WorldView } from '../dist/geometry.js';
import { surface } from '../dist/rendering/surface.js';
import { font } from './adapters/node-font.mjs';
import { game } from '../dist/game/game.js';
import { streetScenery } from '../dist/playfield/drawing.js';
import { ActionLock } from '../dist/units/state.js';
import { STEP_MS } from '../dist/timing.js';
import { sharedSheets, unitPoses } from '../dist/units/families.js';
import { posePictures, poseSheet } from '../dist/units/shared/pose-sheet.js';
import { bringIn } from './adapters/street-units.mjs';

const { sprites } = artwork;

test('every extra drawing fits its pose and changes the visible pixels', () => {
  for (const { poses } of [...Object.values(unitPoses), ...Object.values(sharedSheets)]) {
    for (const pose of Object.values(poses)) {
      let last;

      for (const name of posePictures(pose)) {
        const picture = sprites.get(name);

        assert.ok(picture, name);
        assert.ok(
          picture.pixels.some((pixel) => pixel >>> 24),
          name,
        );

        if (last) {
          assert.equal(picture.width, last.width, name);
          assert.equal(picture.height, last.height, name);
          assert.notDeepEqual(picture.pixels, last.pixels, name);
        }

        last = picture;
      }
    }
  }
});

test('a family can animate a pose from its own PNGs without changing its geometry', () => {
  const pictures = {
    'boxer/guard': sprites.get('player/fighting-stance'),
    'boxer/breathe': sprites.get('player/guard-breath'),
    'boxer/step': sprites.get('player/walk-long-stride'),
  };
  const make = (guard) => poseSheet('boxer', { Guard: guard }, {}, { pictures }).poses.Guard;
  const { animation, ...geometry } = make({ frames: ['breathe'], durationMs: 400, loop: true });

  assert.deepEqual(geometry, make({}));
  assert.deepEqual(animation, {
    images: ['boxer/guard', 'boxer/breathe'],
    durationMs: 400,
    loop: true,
  });
  assert.throws(() => make({ frames: 'breathe' }), TypeError);
  assert.throws(() => make({ frames: [] }), RangeError);
  assert.throws(() => make({ frames: ['breathe'], loop: 'yes' }), TypeError);
  assert.throws(() => make({ frames: ['../guard'] }), TypeError);
  assert.throws(() => make({ frames: ['missing'] }), /No bitmap/);
  assert.throws(() => make({ frames: ['step'] }), /same size/);
  assert.throws(() => make({ frames: ['breathe'], durationMs: 0 }), RangeError);
  assert.throws(() => make({ durationMs: 400, loop: true }), /needs animation frames/);
  assert.throws(
    () =>
      make({ picture: null, anchor: geometry.anchor, hurt: geometry.hurt, frames: ['breathe'] }),
    /visible pose/,
  );
});

test('a high gorilla jump stays behind the HUD at native and enlarged resolutions', () => {
  for (const width of [320, 640]) {
    const current = game({ artwork, font });
    const target = surface({ width, height: (width * 200) / 320 });
    const before = current.drawFrame(target).pixels.slice();
    const gorilla = bringIn(current, 'gorilla', { at: 160 });
    const pose = unitPoses.gorilla.poses.JumpKneesTucked;

    // At the top of the jump the crown would overlap the last four rows of the panel.
    gorilla.state.shownPose = pose;
    gorilla.state.y =
      WorldView.top +
      (WorldView.height * HUD_HEIGHT) / 100 -
      4 +
      pose.drawn.height +
      pose.drawn.bottomInset;

    const after = current.drawFrame(target).pixels;
    const edge = (width * target.height * HUD_HEIGHT) / 100;

    assert.deepEqual(after.subarray(0, edge), before.subarray(0, edge));
    assert.notDeepEqual(after.subarray(edge), before.subarray(edge));
  }
});

// Sample the same real pose through the same camera at different display refresh times.
function stage(role = 'player') {
  const current = game();
  const { camera, units } = current.playfield;
  const scenery = streetScenery({ camera, units, pictures: sprites });
  const actor = bringIn(current, role, { at: 100 });

  function paint(timeMs, progress = 1) {
    const draws = [];
    const screen = {
      view: () => screen,
      fill() {},
      draw(left, top, picture, placement) {
        draws.push({ left, top, picture, ...placement });
      },
    };

    scenery.draw(screen, undefined, progress, timeMs);

    return draws;
  }

  return { current, actor, paint };
}

test('the halfway drawing moves with the old pose until the next turn, even on a hit', () => {
  const { actor, paint } = stage();
  const { WalkLongStride, KnockbackLeaning } = unitPoses.player.poses;
  const { state } = actor;

  state.shownPose = WalkLongStride;
  state.shownFrame.framesLeft = 3;
  const [start] = paint(0);

  assert.equal(start.picture, sprites.get('player/walk-long-stride'));
  state.shownFrame.framesLeft = 2;
  paint(STEP_MS);

  // The next simulation result is already available while the renderer finishes the stride.
  state.shownPose = KnockbackLeaning;
  state.shownFrame.framesLeft = 1;
  const next = actor.sprite();
  const shift = next.top - start.top;

  assert.deepEqual(paint(2 * STEP_MS, 0.4), [{ ...start, top: start.top + 0.4 * shift }]);
  const middle = paint(2 * STEP_MS, 0.5);

  assert.deepEqual(middle, [
    { ...start, top: start.top + 0.5 * shift, picture: sprites.get('player/walk-heel-lift') },
  ]);
  assert.deepEqual(paint(2 * STEP_MS, 0.5), middle);
  assert.equal(paint(2 * STEP_MS)[0].picture, sprites.get(KnockbackLeaning.image));
  assert.equal(state.shownPose, KnockbackLeaning);
  assert.equal(state.shownFrame.framesLeft, 1);

  state.shownPose = WalkLongStride;
  assert.deepEqual(paint(3 * STEP_MS), [start]);
  const held = [{ ...start, picture: middle[0].picture }];

  assert.deepEqual(paint(4 * STEP_MS), held);
  assert.deepEqual(paint(5 * STEP_MS), held);
});

test('the first punch stays extended through contact and retracts during recovery', () => {
  const { actor, paint } = stage();
  const pose = unitPoses.player.poses.ComboFirstPunch;

  actor.state.shownPose = pose;
  actor.state.shownFrame.framesLeft = 1;

  assert.equal(paint(0)[0].picture, sprites.get('player/combo-first-punch'));
  actor.state.shownFrame.framesLeft = 2;
  assert.equal(paint(STEP_MS)[0].picture, sprites.get('player/combo-first-punch'));
  assert.equal(paint(2 * STEP_MS)[0].picture, sprites.get('player/combo-first-retract'));
  assert.equal(paint(4 * STEP_MS)[0].picture, sprites.get('player/combo-first-retract'));
});

test('an idle guard breathes in milliseconds and holds still during repeated paints', () => {
  const { actor, paint } = stage();

  actor.state.shownPose = unitPoses.player.poses.FightingStance;
  const [first] = paint(100);

  assert.equal(first.picture, sprites.get('player/fighting-stance'));
  assert.equal(paint(340)[0].picture, sprites.get('player/guard-breath'));
  assert.equal(paint(580)[0].picture, sprites.get('player/guard-fists-up'));
  assert.equal(paint(580)[0].picture, sprites.get('player/guard-fists-up'));
  assert.equal(paint(820)[0].picture, sprites.get('player/guard-breath'));
  assert.deepEqual(paint(1060), [first]);
  assert.throws(() => paint(-1), RangeError);
  assert.throws(() => paint(NaN), RangeError);
});

test('two Thugs taking the same step keep independent starting times and facing', () => {
  const { current, paint } = stage('thug-from-left');
  const [first] = paint(0);

  bringIn(current, 'thug-from-right', { at: 200 });
  const [advanced, other] = paint(STEP_MS);

  assert.equal(first.picture, sprites.get('thug/walk-long-stride'));
  assert.equal(other.picture, first.picture);
  assert.notEqual(other.mirrored, first.mirrored);
  assert.deepEqual(advanced, { ...first, picture: sprites.get('thug/walk-heel-lift') });
  assert.equal(paint(2 * STEP_MS)[1].picture, advanced.picture);
});

test('the basketball starts turning only when it becomes visible and keeps its anchor', () => {
  const { actor, paint } = stage('basketball');

  assert.deepEqual(paint(0), []);
  actor.state.actionLockTicks = ActionLock.None;
  const [first] = paint(70);

  assert.equal(first.picture, sprites.get('dribbler/thrown-basketball'));
  assert.deepEqual(paint(140), [
    { ...first, picture: sprites.get('dribbler/thrown-basketball-quarter-turn') },
  ]);
  assert.deepEqual(paint(210), [
    { ...first, picture: sprites.get('dribbler/thrown-basketball-half-turn') },
  ]);
  assert.deepEqual(paint(280), [first]);
});
