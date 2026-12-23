import assert from 'node:assert/strict';
import test from 'node:test';
import artwork from '../dist/compiled-artwork.js';
import { streetScenery } from '../dist/playfield/drawing.js';
import { WorldView } from '../dist/geometry.js';
import { STEP_MS } from '../dist/timing.js';
import { Facing } from '../dist/units/facing.js';
import { hit } from '../dist/units/hit.js';
import { Impact } from '../dist/units/impact.js';
import { ScriptedClock } from '../dist/testing/scripted-clock.js';
import { font } from './adapters/node-font.mjs';
import { startCast } from './adapters/play-stage.mjs';
import { unitSpawns } from './adapters/shipped.mjs';

// The rules shove a victim along in a few nudges with a rest after each. The picture has to make one
// slide of them, and has to be at the edge of the street when the victim crashes into it.

const FIGHTERS = ['thug', 'granny', 'gorilla', 'bruiser', 'black-belt', 'dribbler'];
/** Three nudges, two turns apart. After them the victim walks, which moves the picture by its own rule. */
const TURNS = 6;

/** The hero and his victim, turned to each other, with the blow about to land. */
function confront({ kind, x, playerX, talk }) {
  const preset = Object.keys(unitSpawns).find((name) => unitSpawns[name].role === kind);
  const stage = startCast({ cast: [{ preset, x }], playerX, talk });
  const [hero, victim] = stage.game.playfield.units.present();

  // The blow travels the way the hero heads.
  if (x < playerX) {
    hero.face('left');
    hero.appearAt({ x: playerX, y: hero.state.y, facing: Facing.Left });
  }

  return {
    stage,
    victim,
    strike: () =>
      victim.receiveHit(hero, hit(Impact.Low, { height: 32, near: 0, far: 32, damage: 1 })),
  };
}

/** Lands a low blow on a fighter and follows the picture from the turn the shove begins. */
function slide({ kind, x, playerX }) {
  const { stage, victim, strike } = confront({ kind, x, playerX });
  const { camera, units } = stage.game.playfield;
  const scenery = streetScenery({ camera, units, pictures: artwork.sprites });
  const { state } = victim;
  const away = Math.sign(x - playerX);
  let timeMs = 0;

  // One drawing per pose, so that only the slide moves the picture.
  function paint() {
    const pose = state.shownPose;
    const draws = [];
    const screen = {
      view: () => screen,
      fill() {},
      draw(left) {
        draws.push(left);
      },
    };

    state.shownPose = { ...pose, animation: undefined };
    scenery.draw(screen, undefined, 1, timeMs);
    const ruled = victim.sprite().left;

    state.shownPose = pose;

    // The player is drawn last.
    return { behind: (ruled - draws[0]) * away, place: ruled * away };
  }

  function turn() {
    stage.update();
    timeMs += STEP_MS;

    return paint();
  }

  paint();
  turn();
  strike();
  let before = turn();
  let now = turn();

  while (now.place - before.place < 32) {
    assert.ok(timeMs < 1000, `${kind} is never shoved`);
    [before, now] = [now, turn()];
  }

  const shots = [{ ...now, step: now.place - now.behind - (before.place - before.behind) }];
  const crashed = camera.shakeRequested;

  while (shots.length < TURNS) {
    const last = shots.at(-1);
    const next = turn();

    shots.push({ ...next, step: next.place - next.behind - (last.place - last.behind) });
  }

  return { shots, crashed };
}

for (const kind of FIGHTERS) {
  for (const [side, x, playerX] of [
    ['right', 176, 120],
    ['left', 216, 272],
  ]) {
    test(`${kind} knocked to the ${side} slows down all the way and never speeds up again`, () => {
      const { shots, crashed } = slide({ kind, x, playerX });
      const steps = shots.map(({ step }) => step);

      assert.equal(crashed, false, 'the slide stays clear of the edge');
      assert.ok(steps[0] > 30, `the blow sends him off at once: ${steps}`);

      for (let i = 1; i < steps.length; i++) {
        assert.ok(steps[i] <= steps[i - 1] + 1e-9, `turn ${i} is faster than the last: ${steps}`);
        assert.ok(steps[i] > 0, `turn ${i} stands still: ${steps}`);
      }

      for (const { behind } of shots) {
        assert.ok(behind >= -1e-9 && behind <= 32, `the picture is ${behind} units behind`);
      }
    });
  }

  for (const [side, x, playerX] of [
    ['right', 244, 188],
    ['left', 81, 137],
  ]) {
    test(`${kind} is drawn at the ${side} edge as the crash shakes the view`, () => {
      const { shots, crashed } = slide({ kind, x, playerX });

      assert.equal(crashed, true, 'the shove ends at the edge');
      assert.ok(Math.abs(shots[0].behind) < 1e-9, `the picture is ${shots[0].behind} units short`);
    });
  }
}

/** The least of a crashing fighter's picture that stays in view, and the most it goes in half a turn. */
const SEEN_AT_EDGE = 8;
const HALF_TURN_TRAVEL = 48;

for (const kind of FIGHTERS) {
  for (const [side, x, playerX] of [
    ['right', 304, 248],
    ['left', 40, 96],
  ]) {
    test(`${kind} shoved from close to the ${side} edge is seen to fly there and crash`, () => {
      const { stage, strike } = confront({ kind, x, playerX });
      const { camera, units } = stage.game.playfield;
      const scenery = streetScenery({ camera, units, pictures: artwork.sprites });
      const shown = [];
      let timeMs = 0;
      let crash;

      function paint(progress) {
        const draws = [];
        const screen = {
          view: () => screen,
          fill() {},
          draw(left, top, picture, size) {
            draws.push({ left, right: left + size.width });
          },
        };

        scenery.draw(screen, undefined, progress, timeMs);

        // The player is drawn last.
        return draws[0];
      }

      paint(1);
      strike();

      while (crash === undefined || shown.length < 2 * (crash + 2)) {
        assert.ok(timeMs < 1000, `${kind} never reaches the edge`);
        stage.update();
        timeMs += STEP_MS;
        shown.push(paint(0.5), paint(1));

        if (crash === undefined && camera.shakeRequested) {
          crash = shown.length / 2;
        }
      }

      for (const [i, { left, right }] of shown.entries()) {
        const seen =
          Math.min(right, WorldView.left + WorldView.width) - Math.max(left, WorldView.left);

        assert.ok(seen >= SEEN_AT_EDGE, `${seen} units of him show in picture ${i}`);

        const step = Math.abs(left - (shown[i - 1]?.left ?? left));

        assert.ok(step <= HALF_TURN_TRAVEL, `he jumps ${step} units in picture ${i}`);
      }
    });
  }
}

for (const [side, x, playerX] of [
  ['right', 272, 216],
  ['left', 80, 136],
]) {
  test(`the view shakes once the victim has been seen to reach the ${side} edge`, async () => {
    const clock = new ScriptedClock();
    const { stage, victim, strike } = confront({
      kind: 'thug',
      x,
      playerX,
      talk: { artwork, font, clock, renderer: { render() {} } },
    });
    const { game } = stage;
    const { camera, units } = game.playfield;
    const { drawFrame } = game;
    const shown = [];

    game.drawFrame = (target, ...rest) => {
      shown.push({ shaken: camera.shaken, left: victim.sprite().left });

      return drawFrame(target, ...rest);
    };

    strike();

    for (let turn = 0; turn < TURNS + 4; turn++) {
      units.prepareActions();
      units.advanceAnimations();
      units.showSelectedPoses();
      units.unitsMovedSincePicture = true;
      await game.playfield.step();
    }

    const shake = shown.findIndex(({ shaken }) => shaken);

    assert.ok(shake > 0, 'the crash shakes the view');
    assert.equal(shown.filter(({ shaken }) => shaken).length, 1);
    assert.equal(shown[shake].left, shown[shake - 1].left, 'he was already seen at the edge');
    assert.notEqual(shown[shake].left, shown[0].left);
  });
}
