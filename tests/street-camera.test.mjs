import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { GameComponents } from '../dist/game/components.js';
import { runSession } from './level-game-fixture.mjs';
import { replay } from './replays/controller.mjs';
import { entryState, scenarios } from './replays/scenarios.mjs';

const random = JSON.parse(readFileSync(new URL('./replays/random.json', import.meta.url)));
const { records } = JSON.parse(
  readFileSync(new URL('./replays/observations.json', import.meta.url)),
);

// Captured before the camera migration at 52a2bcb. Each digest covers the
// chronological observations below. The independent DOS/Canvas replay fixture
// still checks the complete displays, ticks, game state, speaker and random tape.
const before = {
  1: {
    prefill: '47913c0894975797c9606af755c698b0ce1169bf113370c831b8f0f91eca288e',
    trace: 'a04f476a01b142a97e2e4103a31bba26922bae70224fff8605c4b4d1b99f0999',
    gates: [
      [1, 40, 'scrolling'],
      [280, 81, 'encounter-paused'],
      [444, 82, 'scrolling'],
      [835, 116, 'background-held'],
      [906, 40, 'scrolling'],
    ],
  },
  6: {
    prefill: '173045c9bb3e4220574088e1d57a44fffb1b1f45d4af2b21162464c57033a8ec',
    trace: '54aef49b0672d1e220d665e28e54a2669a600423ddeae77152f3bd8cd0e77f1a',
    gates: [
      [1, 80, 'scrolling'],
      [249, 116, 'background-held'],
      [275, 40, 'scrolling'],
    ],
  },
};

function cameraSample(game) {
  const camera = game.camera;

  return [
    camera.worldColumn,
    camera.phasePixels,
    camera.stepPixels,
    camera.requestedPixelsPerUpdate,
    game.stage.encounter.scrollGate,
    game.session.active.difficulty,
    game.renderer.rendererResponsePhase,
    game.renderer.rendererCombinedPhase,
    game.entities.items.map((actor) =>
      actor.role === 255 ? null : [actor.role, actor.x, actor.linkedAnchorX],
    ),
  ];
}

function writeSample(hash, value) {
  hash.update(JSON.stringify(value)).update('\n');
}

for (const level of [1, 6]) {
  const scenario = scenarios.find((scenario) => scenario.id === `ending-${level}`);

  for (const profile of ['cga', 'ega']) {
    test(`level ${level} ${profile} prefill presents all 40 columns and linked actor positions`, async () => {
      const seen = [];
      const hash = createHash('sha256');

      await runSession(profile, (name, game) => {
        if (name === 'menu.ready') {
          game.keyboard.press('Digit4', '4');
        } else if (name === 'stage.setup') {
          Object.assign(game.components.session.active, entryState(scenario));
        } else if (name === 'frame.after' && game.components.camera.stepPixels === 8) {
          const sample = cameraSample(game.components);

          seen.push(sample[0]);
          assert.equal(game.components.camera.viewportLeftPixels, (sample[0] - 40) * 8);
          writeSample(hash, sample);
        }

        return name === 'stage.enter';
      });
      const origin = level === 1 ? 0 : 40;

      assert.deepEqual(
        seen,
        Array.from({ length: 40 }, (_, i) => origin + i + 1),
      );
      assert.equal(hash.digest('hex'), before[level].prefill);
    });

    test(`level ${level} ${profile} camera follows the recorded controls, gates and ordered random draws`, async () => {
      const hash = createHash('sha256');
      const gates = [];
      const tape = random[scenario.id];
      const original = records[`${scenario.id}/${profile}`].intervals;
      let draw = 0;
      let interval = 0;
      let previous;

      await replay(
        scenario,
        profile,
        (frame, limit) => {
          const [at, bound, value] = tape[draw++];

          assert.deepEqual([frame, limit], [at, bound]);
          writeSample(hash, ['draw', frame, limit, value]);

          return value;
        },
        (observed) => {
          const expected = original[interval++];

          for (const key of ['frame', 'tick', 'state', 'pixels', 'presentations', 'audio']) {
            assert.deepEqual(observed[key], expected[key], key);
          }
        },
        (frame, game) => {
          const sample = cameraSample(game);

          writeSample(hash, [frame, ...sample]);
          const gate = game.stage.encounter.scrollGate;

          if (gate !== previous) {
            gates.push([frame, sample[0], gate]);
            previous = gate;
          }
        },
      );
      assert.equal(draw, tape.length);
      assert.equal(interval, original.length);
      assert.deepEqual(gates, before[level].gates);
      assert.equal(hash.digest('hex'), before[level].trace);
    });
  }
}

test('camera speed requests retain both hysteresis bands and apply whole-column pulses', () => {
  const game = new GameComponents();
  const player = game.entities.items[game.entities.playerEntitySlot];
  const observed = [];

  for (const x of [187, 188, 189, 190, 190, 204, 205, 205, 203, 202, 188, 187, 255, 256, 0, 0]) {
    player.x = x;
    game.camera.followPlayer(player.x);
    observed.push([game.camera.requestedPixelsPerUpdate, game.camera.stepPixels]);
  }

  assert.deepEqual(observed, [
    [0, 0],
    [0, 0],
    [0, 0],
    [1, 8],
    [1, 0],
    [1, 8],
    [2, 0],
    [2, 8],
    [2, 0],
    [1, 8],
    [1, 0],
    [0, 0],
    [1, 8],
    [2, 0],
    [1, 8],
    [0, 0],
  ]);
});

test('a pending hit draws four samples on each scenery command, in shared combat RNG order', () => {
  const bounds = [];
  const game = new GameComponents(undefined, (limit) => {
    bounds.push(limit);

    return (bounds.length * 7 + 9) % limit;
  });

  game.session.active.variant = 1;
  game.background.resetBackgroundColumnSlots();
  game.background.initializeBackgroundColumnStream();
  game.renderer.rendererResponseCount = 3;
  game.randomInteger(17);
  game.background.interpretBackgroundColumnStream();
  game.randomInteger(5);
  game.background.advanceSceneScrollAndTileCache();
  assert.deepEqual(bounds, [17, ...Array(20).fill(100), 5]);
  assert.deepEqual(
    [game.renderer.rendererResponsePhase, game.renderer.rendererCombinedPhase],
    [3, 3],
  );
  game.renderer.rendererResponseCount = 255;
  game.background.interpretBackgroundColumnStream();
  assert.equal(bounds.length, 22);
});

test('partial camera steps shift the grid once, including a pause at the last pixel', () => {
  const game = new GameComponents();
  const world = game.background;

  world.resetBackgroundColumnSlots();
  game.camera.phasePixels = 7;
  game.renderer.rendererResponseCount = 255;

  for (let i = 0; i < 40; i++) {
    game.renderer.primaryTiles[160 + i] = i;
  }

  for (const [slot, x, anchor] of [
    [0, 0, 0],
    [1, 256, 1],
    [2, 511, 255],
    [3, 17, 19],
  ]) {
    Object.assign(game.entities.items[slot], {
      role: slot === 3 ? 255 : 0,
      x,
      linkedAnchorX: anchor,
    });
  }

  const events = [];

  for (const [step, gate] of [
    [1, 'scrolling'],
    [2, 'scrolling'],
    [4, 'scrolling'],
    [1, 'encounter-paused'],
    [1, 'scrolling'],
    [1, 'scrolling'],
    [1, 'scrolling'],
    [1, 'scrolling'],
    [1, 'scrolling'],
    [1, 'scrolling'],
    [1, 'scrolling'],
    [1, 'scrolling'],
    [2, 'background-held'],
    [2, 'scrolling'],
    [3, 'scrolling'],
    [8, 'scrolling'],
    [0, 'scrolling'],
  ]) {
    game.stage.encounter.scrollGate = gate;
    game.camera.stepPixels = step;
    world.advanceSceneScrollAndTileCache();
    events.push([
      game.camera.worldColumn,
      game.camera.phasePixels,
      game.renderer.primaryTiles[160],
      game.entities.items.slice(0, 4).map((actor) => [actor.x, actor.linkedAnchorX]),
    ]);
  }

  assert.deepEqual(
    events.map((event) => event.slice(0, 3)),
    [
      [0, 6, 0],
      [0, 4, 0],
      [0, 0, 0],
      [0, 0, 0],
      [1, 7, 1],
      [1, 6, 1],
      [1, 5, 1],
      [1, 4, 1],
      [1, 3, 1],
      [1, 2, 1],
      [1, 1, 1],
      [1, 0, 2],
      [1, 0, 2],
      [2, 6, 2],
      [2, 3, 2],
      [3, 3, 3],
      [3, 3, 3],
    ],
  );
  assert.deepEqual(events[0][3], [
    [511, 255],
    [255, 0],
    [510, 254],
    [17, 19],
  ]);
  assert.deepEqual(events.at(-1)[3], [
    [484, 228],
    [228, 229],
    [483, 227],
    [17, 19],
  ]);
});
