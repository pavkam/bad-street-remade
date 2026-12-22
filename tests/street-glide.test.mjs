import assert from 'node:assert/strict';
import test from 'node:test';
import { image } from '../dist/rendering/index.js';
import { streetScenery } from '../dist/playfield/drawing.js';
import {
  StreetColumnUnits,
  streetView,
  UNITS_PER_ART_PIXEL,
  worldCoordinate,
  WorldView,
} from '../dist/geometry.js';
import { STEP_MS } from '../dist/timing.js';
import { startCast } from './adapters/play-stage.mjs';

// The camera goes forward by a whole column and then rests for a turn or two. The picture makes one even
// movement of that, and nobody on the street moves against it.

const FIRST_COLUMN = 60;
const REFRESHES = [0.25, 0.5, 0.75, 1];

const blank = (width, height) => image({ width, height, pixels: new Uint32Array(width * height) });

/** Whoever is on the street with the player: the first of the cast, or what he has just let go of. */
function companion({ preset = 'thug-from-right', x = 220, lets }) {
  const stage = startCast({ cast: [{ preset, x }] });
  const { units } = stage.game.playfield;

  if (lets) {
    stage.until(() => stage.present(lets));
    stage.update();
  }

  return { units, unit: lets ? units.unitOf(stage.first(lets)) : units.present()[1] };
}

/**
 * Plays turns in which the camera steps as told and lists what each refresh shows. `act` moves the one
 * who is watched, before the turn it is told.
 */
function ride(steps, { opening = 0, act, ...who } = {}) {
  const { units, unit } = companion(who);
  const everyone = units.present().filter((one) => one === unit || one.state === units.player);
  const cast = { player: units.player, present: () => everyone };
  const panorama = blank(2048, 200);
  let column = FIRST_COLUMN;
  let timeMs = 0;
  let shown;
  const layer = (left) => ({
    fill() {},
    draw(x, _top, picture) {
      if (picture === panorama && x === 0) {
        shown.street = left;
      } else if (picture !== panorama) {
        shown.bodies.push(x);
      }
    },
  });
  const camera = {
    get view() {
      return streetView(column, false);
    },
  };
  const { drawn, artScale } = unit.state.shownPose;
  const still = blank((drawn.width * artScale) / UNITS_PER_ART_PIXEL, 80);
  const scenery = streetScenery({ camera, units: cast, pictures: { get: () => still } });
  const refreshes = [];

  scenery.enter(panorama, FIRST_COLUMN);

  function present(at) {
    shown = { bodies: [] };
    scenery.draw({ view: (area) => layer(area.left), draw() {} }, undefined, at, timeMs);
    refreshes.push(shown);
  }

  present(1);

  for (const [turn, step] of steps.entries()) {
    column += step;
    // Everyone moves left with the street.
    unit.state.x = worldCoordinate(unit.state.x - step * StreetColumnUnits);
    act?.({ turn, unit, remove: () => everyone.splice(everyone.indexOf(unit), 1) });
    timeMs += turn < opening ? 0 : STEP_MS;
    REFRESHES.forEach(present);
  }

  return refreshes;
}

const travel = (shown) => shown.slice(1).map(({ street }, i) => street - shown[i].street);

for (const [pace, pattern] of [
  ['walks', [1, 0, 0]],
  ['runs', [1, 0]],
]) {
  const steps = Array.from({ length: 24 }, (_, turn) => pattern[turn % pattern.length]);

  test(`the street glides at one speed while the camera ${pace}`, () => {
    const speeds = travel(ride(steps)).slice(6 * REFRESHES.length);
    const expected = StreetColumnUnits / pattern.length / REFRESHES.length;

    for (const speed of speeds) {
      assert.ok(
        Math.abs(speed - expected) < 1e-6,
        `${speed} units in one refresh, not ${expected}`,
      );
    }
  });

  test(`nobody moves against the street while the camera ${pace}`, () => {
    const places = ride(steps).map(({ street, bodies }) => street + bodies[0]);

    for (const place of places) {
      assert.ok(Math.abs(place - places[0]) < 1e-6, `he slid from ${places[0]} to ${place}`);
    }
  });
}

test('the street comes to rest where the camera did, without going back', () => {
  const shown = ride([1, 0, 1, 0, 1, 0, ...Array(8).fill(0)]);

  assert.ok(travel(shown).every((step) => step >= 0));
  assert.equal(shown.at(-1).street, streetView(FIRST_COLUMN + 3, false).left);
});

test('the opening of a street scrolls in without a lag', () => {
  const shown = ride([1, 1, 1, 1], { opening: 4 });

  assert.equal(shown.at(-1).street, streetView(FIRST_COLUMN + 4, false).left);
});

const running = (turns) => Array.from({ length: turns }, (_, turn) => (turn + 1) % 2);

/** The refreshes that show the one who is watched; the player is drawn last. */
const seen = (shown) => shown.filter(({ bodies }) => bodies.length > 1);

for (const [thing, width, who] of [
  ['a bomb', 24, { preset: 'shorty', x: 200, lets: 'bomb' }],
  ['a fighter', 40, { x: 60 }],
]) {
  test(`${thing} left behind goes out at the edge as evenly as the street`, () => {
    const shown = ride(running(60), {
      ...who,
      act: ({ turn, unit }) => {
        if (turn === 0) {
          unit.state.x = 60;
        }
      },
    }).slice(2 * REFRESHES.length);
    const place = shown[0].street + shown[0].bodies[0];

    for (const { street, bodies } of shown) {
      const due = place - street;
      const inView = (left) => left + width > WorldView.left + 1 && left < WorldView.left + 48;

      if (inView(due)) {
        assert.equal(bodies.length, 2, `it is missing at ${due}`);
        assert.ok(Math.abs(bodies[0] - due) < 1e-6, `it is at ${bodies[0]}, not ${due}`);
      } else {
        assert.ok(bodies.length < 2 || !inView(bodies[0]), `it is back at ${bodies[0]}`);
      }
    }
  });
}

test('one who is taken away stays on his place in the street for his last turn', () => {
  const shown = ride(running(21), { act: ({ turn, remove }) => turn === 20 && remove() });
  const last = seen(shown).slice(-REFRESHES.length);
  const places = last.map(({ street, bodies }) => street + bodies[0]);

  assert.equal(shown.at(-1).bodies.length, 1, 'he is gone at the end of it');

  for (const place of places) {
    assert.ok(Math.abs(place - places[0]) < 1e-6, `he slid from ${places[0]} to ${place}`);
  }
});

test('a rider put just out of sight on the left is not seen until he rides in', () => {
  /** Out of the picture on the right, and where the rules bring him back from there. */
  const beyond = 397;
  const waiting = 434;
  const shown = ride(running(24), {
    preset: 'biker',
    act: ({ turn, unit }) => {
      if (turn < 10) {
        unit.state.x = beyond;
      } else if (turn < 20) {
        unit.state.x = waiting;
      } else {
        unit.state.x = worldCoordinate(waiting + (turn - 19) * 24);
      }
    },
  });
  const from = (turn) => 1 + turn * REFRESHES.length;

  const inView = ({ bodies }) => bodies[0] + 96 > WorldView.left + 1e-6 && bodies[0] < 344;

  assert.equal(shown.slice(from(11), from(20)).filter(inView).length, 0, 'he waits out of sight');
  assert.ok(shown.slice(from(20)).some(inView), 'he rides in');
});

test('one who walks in from the left while the camera runs comes in little by little', () => {
  const pace = 7;
  const width = 48;
  const shown = ride(running(60), {
    act: ({ turn, unit }) => {
      unit.state.x = worldCoordinate(turn < 10 ? 440 : unit.state.x + pace);
    },
  }).slice(1 + 10 * REFRESHES.length);
  const edges = shown
    .map(({ bodies }) => bodies[0] + width - WorldView.left)
    .filter((edge) => Math.abs(edge) < 40);

  assert.ok(edges.at(-1) > 20, 'he comes in');
  // The camera takes four units of his seven back each turn.
  const most = Math.max(...edges.slice(1).map((edge, i) => edge - edges[i]));

  assert.ok(most <= 4, `he came in by ${most} units in one refresh`);
});
