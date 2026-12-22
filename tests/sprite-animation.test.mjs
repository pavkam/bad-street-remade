import assert from 'node:assert/strict';
import test from 'node:test';
import artwork from '../dist/compiled-artwork.js';
import {
  HUD_HEIGHT,
  StreetColumnUnits,
  toFractions,
  UnitWidth,
  WORLD_WIDTH,
  WorldView,
} from '../dist/geometry.js';
import { surface } from '../dist/rendering/surface.js';
import { font } from './adapters/node-font.mjs';
import { game } from '../dist/game/game.js';
import { streetScenery } from '../dist/playfield/drawing.js';
import { unitMotion } from '../dist/playfield/motion.js';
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

test('a thrown banana puts yellow pixels on the screen while it flies', () => {
  const current = game({ artwork, font, randomInteger: () => 0 });
  const target = surface({ width: 320, height: 200 });
  const { units, camera } = current.playfield;

  bringIn(current, 'player', { at: 40 });
  const gorilla = bringIn(current, 'gorilla', { at: 260 });
  const motion = unitMotion(units, camera);
  const paint = () => current.drawFrame(target).pixels.slice();
  const isYellow = (pixel) =>
    (pixel & 0xff) > 200 && ((pixel >>> 8) & 0xff) > 180 && ((pixel >>> 16) & 0xff) < 80;
  let flown = 0;

  gorilla.beginBehavior({ create: () => gorilla.jumpAttack() });

  for (let i = 0; i < 40; i++) {
    units.prepareActions();
    units.advanceAnimations();
    units.unitsMovedSincePicture = true;
    motion.update();
    units.showSelectedPoses();

    const banana = units.present().find(({ state }) => state.role === 'banana');

    // The player is painted over everything, so a banana about to hit him is partly behind him.
    if (banana?.sprite()?.image && banana.state.x > units.player.x + UnitWidth.player) {
      const withBanana = paint();
      const shown = banana.state.shownPose;

      banana.state.shownPose = undefined;
      const without = paint();
      const added = withBanana.filter((pixel, at) => pixel !== without[at] && isYellow(pixel));

      assert.ok(added.length > 20, `${added.length} yellow pixels in update ${i}`);
      banana.state.shownPose = shown;
      flown++;
    }
  }

  assert.ok(flown >= 4, `drawn clear of the player in ${flown} updates`);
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
    // The street is shown at the mean of the camera's places: a third of the column now, then two of four.
    const [second] = paint(2 * STEP_MS);

    assert.ok(Math.abs(second.left - (start + 2 * distance - StreetColumnUnits / 3)) < 1e-9);
    state.shownFrame.framesLeft--;
    const [third] = paint(3 * STEP_MS);

    assert.ok(Math.abs(third.left - (start + 3 * distance - StreetColumnUnits / 2)) < 1e-9);
  }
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

  // Facing left, being pushed right is backwards: three tenths of the way at once, then easing up.
  const back = run(Facing.Left, 40);

  assert.ok(Math.abs(back.first - (back.start + 40 - 28)) < 1e-9);
  assert.ok(Math.abs(back.second - (back.start + 40 - 28 * Math.exp(-STEP_MS / 80))) < 1e-9);
  assert.equal(run(Facing.Left, 67).first, back.start + 67 - 32, 'never more than 32 units behind');
  assert.equal(run(Facing.Right, 40).first, back.start + 40, 'forward is shown as ruled');
  assert.equal(run(Facing.Left, 6).first, back.start + 6, 'a stride-sized step is not eased');
  assert.equal(run(Facing.Left, 200).first, back.start + 200, 'a teleport is not eased');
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

test('a unit crosses the seam of the world at the left edge as evenly as the rest of the street', () => {
  for (const [role, pose, speed, hold] of [
    ['biker', 'RideLeaningForward', 27, 1],
    ['shorty', 'WalkLongStride', 3, 2],
  ]) {
    for (const sign of [-1, 1]) {
      const { actor, paint } = stage(role);
      const { state } = actor;

      state.shownPose = { ...unitPoses[role].poses[pose], animation: undefined };
      state.facing = sign === 1 ? Facing.Right : Facing.Left;
      state.seen.facing = state.facing;
      state.x = sign === 1 ? WORLD_WIDTH - 2 * speed * hold : 2 * speed * hold - 1;
      let [last] = paint(0);

      state.motion.framesLeft = MotionFrames.Continuous;
      state.motion.speed = toFractions(speed * sign);

      for (let turn = 1; turn <= 4 * hold; turn++) {
        const first = (turn - 1) % hold === 0;

        if (first) {
          state.x = (state.x + sign * speed * hold + WORLD_WIDTH) % WORLD_WIDTH;
        }

        state.shownFrame.framesLeft = hold - ((turn - 1) % hold);

        for (const progress of [0.5, 1]) {
          const [next] = paint(turn * STEP_MS, progress);

          assert.equal(next.left - last.left, (sign * speed) / 2, `${role}, turn ${turn}`);
          last = next;
        }
      }
    }
  }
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

test('a turn on the spot shows the pose from its first drawing, for the hands and for whom they swing', () => {
  for (const [role, pose, later] of [
    ['player', unitPoses.player.poses.GrabLeanBack, 'player/grab-head-back'],
    ['thug-from-left', unitPoses.thug.poses.FlinchKnifeAtHip, 'thug/flinch-head-back'],
  ]) {
    const { actor, paint } = stage(role);
    const { state } = actor;

    state.shownPose = pose;
    state.facing = Facing.Left;
    state.seen.facing = Facing.Left;
    state.shownFrame.framesLeft = 2;
    assert.equal(paint(0)[0].picture, sprites.get(pose.image));
    assert.equal(paint(2 * STEP_MS)[0].picture, sprites.get(later));

    // Held on in the same pose, he does not start it again.
    state.shownFrame.framesLeft = 2;
    assert.equal(paint(3 * STEP_MS)[0].picture, sprites.get(later));

    actor.turnOnTheSpot('forward');
    assert.equal(state.facing, Facing.Right);
    assert.equal(paint(4 * STEP_MS)[0].picture, sprites.get(pose.image), role);
    assert.equal(
      paint(4 * STEP_MS)[0].picture,
      sprites.get(pose.image),
      'a repaint changes nothing',
    );
    assert.equal(paint(6 * STEP_MS)[0].picture, sprites.get(later));
  }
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

test('the basketball starts turning as it is let go and keeps its anchor', () => {
  const { paint } = stage('basketball');
  const [first] = paint(0);

  assert.equal(first.picture, sprites.get('dribbler/thrown-basketball'));
  assert.deepEqual(paint(70), [
    { ...first, picture: sprites.get('dribbler/thrown-basketball-quarter-turn') },
  ]);
  assert.deepEqual(paint(140), [
    { ...first, picture: sprites.get('dribbler/thrown-basketball-half-turn') },
  ]);
  assert.deepEqual(paint(210), [first]);
});
