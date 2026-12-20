import assert from 'node:assert/strict';
import test from 'node:test';
import artwork from '../dist/compiled-artwork.js';
import { HUD_HEIGHT, StreetColumnUnits, toFractions, WorldView } from '../dist/geometry.js';
import { surface } from '../dist/rendering/surface.js';
import { font } from './adapters/node-font.mjs';
import { game } from '../dist/game/game.js';
import { streetScenery } from '../dist/playfield/drawing.js';
import { ActionLock } from '../dist/units/state.js';
import { Facing, MotionFrames } from '../dist/units/facing.js';
import { STEP_MS } from '../dist/timing.js';
import { sharedSheets, unitPoses } from '../dist/units/families.js';
import { posePictures, poseSheet } from '../dist/units/shared/pose-sheet.js';
import { bringIn } from './adapters/street-units.mjs';

const { sprites } = artwork;

test("Granny's head and torso keep their size while her feet change stride", () => {
  const { WalkLongStride, WalkFeetTogether } = unitPoses.granny.poses;
  const steps = [WalkLongStride, WalkFeetTogether].flatMap((pose) => [...posePictures(pose)]);

  // Measure the actual silhouette. The canvases differ to fit her extended heel.
  for (const [part, from, to] of [
    ['head', 0, 20],
    ['shoulders', 20, 32],
  ]) {
    const widths = steps.map((name) => {
      const { pixels, width } = sprites.get(name);
      const columns = new Set();

      for (let i = from * width; i < to * width; i++) {
        if (pixels[i] >>> 24) {
          columns.add(i % width);
        }
      }

      return columns.size;
    });

    assert.ok(Math.max(...widths) - Math.min(...widths) <= 1, `${part} widths ${widths}`);
  }
});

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
    frames: [{ image: 'boxer/guard' }, { image: 'boxer/breathe' }],
    durationMs: 400,
    loop: true,
  });
  assert.throws(() => make({ frames: 'breathe' }), TypeError);
  assert.throws(() => make({ frames: [] }), RangeError);
  assert.throws(() => make({ frames: ['breathe'], loop: 'yes' }), TypeError);
  assert.throws(() => make({ frames: ['../guard'] }), TypeError);
  assert.throws(() => make({ frames: ['missing'] }), /No bitmap/);
  assert.throws(() => make({ frames: ['step'] }), /same size/);
  assert.throws(() => make({ frames: [null] }), TypeError);
  assert.throws(() => make({ frames: [{ picture: 'breathe', offsetX: 1.5 }] }), RangeError);
  assert.throws(() => make({ frames: [{ picture: 'breathe', extraHeight: -1 }] }), RangeError);
  assert.throws(() => make({ frames: [{ picture: 'breathe', offsetY: NaN }] }), /offsetY/);
  assert.throws(() => make({ frames: [{ picture: 'breathe', shift: 2 }] }), /shift/);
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

test('one rules step travels evenly through a held drawing, a repaint and camera scroll', () => {
  for (const sign of [-1, 1]) {
    const { current, actor, paint } = stage();
    const { state } = actor;
    const distance = 3 * sign;

    state.facing = sign === 1 ? Facing.Right : Facing.Left;
    state.shownPose = { ...unitPoses.player.poses.WalkLongStride, animation: undefined };
    const start = paint(0)[0].left;

    state.motion.framesLeft = MotionFrames.Continuous;
    state.motion.speed = toFractions(distance);
    state.x += distance * 3;
    state.shownFrame.framesLeft = 3;

    assert.equal(paint(STEP_MS, 0.5)[0].left, start + distance / 2);
    assert.equal(paint(STEP_MS)[0].left, start + distance);
    assert.equal(paint(STEP_MS)[0].left, start + distance);
    assert.equal(state.x, 100 + distance * 3);

    current.playfield.camera.worldColumn++;
    state.x -= StreetColumnUnits;
    state.shownFrame.framesLeft--;
    assert.equal(paint(2 * STEP_MS)[0].left, start + 2 * distance - StreetColumnUnits);
    state.shownFrame.framesLeft--;
    assert.equal(paint(3 * STEP_MS)[0].left, start + 3 * distance - StreetColumnUnits);
  }
});

test('a planted stride holds each drawing where it appeared and keeps a quarter of the travel', () => {
  const { actor, paint } = stage();
  const { state } = actor;
  const distance = 3;

  state.facing = Facing.Right;
  state.shownPose = unitPoses.player.poses.WalkLongStride;
  state.shownFrame.framesLeft = 3;
  assert.ok(state.shownPose.plantFeet);
  const start = paint(0)[0].left;

  state.motion.framesLeft = MotionFrames.Continuous;
  state.motion.speed = toFractions(distance);
  state.x += distance * 3;

  // Only a quarter of the body's travel through the first drawing shows.
  assert.equal(paint(STEP_MS, 0.5)[0].left, start + 0.25 * (distance / 2));
  assert.equal(paint(STEP_MS)[0].left, start + 0.25 * distance);
  assert.equal(paint(STEP_MS)[0].left, start + 0.25 * distance);
  assert.equal(state.x, 100 + distance * 3);

  // The second drawing appears halfway through the second turn and holds from that place.
  const { offsetX } = state.shownPose.animation.frames[1];

  state.shownFrame.framesLeft--;
  assert.equal(paint(2 * STEP_MS)[0].left, start + offsetX + 2 * distance - 0.75 * 1.5);
  state.shownFrame.framesLeft--;
  assert.equal(paint(3 * STEP_MS)[0].left, start + offsetX + 3 * distance - 0.75 * 4.5);
  assert.equal(paint(3 * STEP_MS)[0].left, start + offsetX + 3 * distance - 0.75 * 4.5);
});

test('a shove backwards trails the rules and eases in, a shove towards the attacker or a stride does not', () => {
  const run = (facing, distance) => {
    const { actor, paint } = stage('thug-from-left');
    const { state } = actor;

    state.facing = facing;
    state.shownPose = unitPoses.thug.poses.KnockbackSeated;
    const start = paint(0)[0].left;

    state.x += distance;

    return { start, first: paint(STEP_MS)[0].left, second: paint(2 * STEP_MS)[0].left };
  };

  // Facing left, being pushed right is backwards: 32 units at most behind the rules, easing up.
  const back = run(Facing.Left, 40);

  assert.equal(back.first, back.start + 40 - 32);
  assert.ok(Math.abs(back.second - (back.start + 40 - 32 * Math.exp(-STEP_MS / 60))) < 1e-9);
  assert.equal(run(Facing.Right, 40).first, back.start + 40, 'forward is shown as ruled');
  assert.equal(run(Facing.Left, 6).first, back.start + 6, 'a stride-sized step is not eased');
  assert.equal(run(Facing.Left, 200).first, back.start + 200, 'a teleport is not eased');
});

test('a stride that does not plant its feet slides with the body, and planting needs a drawing to hold', () => {
  assert.equal(unitPoses.player.poses.FightingStance.plantFeet, undefined);
  assert.throws(
    () => poseSheet('player', { WalkLongStride: { plantFeet: true } }).poses.WalkLongStride,
    /needs extra drawings/,
  );
  assert.throws(
    () => poseSheet('player', { WalkLongStride: { plantFeet: 'yes', frames: ['walk-heel-lift'] } }),
    TypeError,
  );
});

test('a blocked step stays still and a turn across the world seam never sweeps the screen', () => {
  const { actor, paint } = stage();
  const { state } = actor;

  state.shownPose = { ...unitPoses.player.poses.FightingStance, animation: undefined };
  const [start] = paint(0);

  state.motion.framesLeft = MotionFrames.Continuous;
  state.motion.speed = toFractions(3);
  state.shownFrame.framesLeft = 3;
  assert.deepEqual(paint(STEP_MS), [start]);
  state.x = 480;
  state.facing = Facing.Left;
  assert.deepEqual(paint(2 * STEP_MS, 0.75), [start]);
  assert.notDeepEqual(paint(2 * STEP_MS), [start]);
});

test('a roll keeps its travel even when the picture flips at the end of the turn', () => {
  const { actor, paint } = stage('black-belt');
  const { state } = actor;

  state.shownPose = { ...unitPoses['black-belt'].poses.RollSideways, animation: undefined };
  const [start] = paint(0);

  state.x += 9;
  state.facing = state.facing === Facing.Left ? Facing.Right : Facing.Left;
  assert.deepEqual(paint(STEP_MS, 0.5), [{ ...start, left: start.left + 4.5 }]);
  assert.notEqual(paint(STEP_MS)[0].mirrored, start.mirrored);
});

test('a shorter hit pose cannot drag the old drawing down or change its bearing early', () => {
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

  assert.notEqual(next.top, start.top);
  assert.notEqual(next.left, start.left);

  assert.deepEqual(paint(2 * STEP_MS, 0.4), [start]);
  const middle = paint(2 * STEP_MS, 0.5);

  assert.equal(middle[0].picture, sprites.get('player/walk-heel-lift'));
  assert.equal(middle[0].top + middle[0].height, start.top + start.height);
  assert.deepEqual(paint(2 * STEP_MS, 0.5), middle);
  assert.equal(paint(2 * STEP_MS)[0].picture, sprites.get(KnockbackLeaning.image));
  assert.equal(state.shownPose, KnockbackLeaning);
  assert.equal(state.shownFrame.framesLeft, 1);

  state.shownPose = WalkLongStride;
  assert.deepEqual(paint(3 * STEP_MS), [start]);
  assert.deepEqual(paint(4 * STEP_MS), middle);
  assert.deepEqual(paint(5 * STEP_MS), middle);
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
  assert.equal(advanced.picture, sprites.get('thug/walk-heel-lift'));
  const mirrored = paint(2 * STEP_MS)[1];

  assert.equal(mirrored.picture, advanced.picture);
  assert.equal(mirrored.left - other.left, first.left - advanced.left);
  assert.equal(advanced.top + advanced.height, first.top + first.height);
  assert.equal(mirrored.top + mirrored.height, other.top + other.height);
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
