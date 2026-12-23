import { NO_OUTPUT } from '../dist/audio/index.js';
import { STEP_MS } from '../dist/timing.js';
import { ScriptedClock } from '../dist/testing/scripted-clock.js';
import { font } from './adapters/node-font.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { game as createGame } from '../dist/game/game.js';
import { scoreOf, setScore, useMode } from './adapters/session-probe.mjs';
import artwork from '../dist/compiled-artwork.js';

const cases = [
  { name: 'unranked score', waits: 70, pictures: 1 },
  { name: 'name entered', ranked: true, waits: 89, pictures: 14 },
  { name: 'fire held at name entry', ranked: true, held: true, waits: 89, pictures: 14 },
  { name: 'menu key during score display', keyAt: 6, waits: 6, pictures: 1 },
  { name: 'full demo exit', attract: 240, waits: 170, pictures: 1 },
  { name: 'demo expires inside the table', attract: 2, waits: 172, pictures: 2 },
  { name: 'menu key inside nested exit', attract: 2, keyAt: 5, waits: 5, pictures: 2 },
  { name: 'fire during final demo wait', attract: 240, fireAt: 73, waits: 73, pictures: 1 },
];

const ANSWER_TURN = 12;

// The menu is up for three seconds before the key.
const TURNS_BEFORE_START = 53;

async function observe(scenario) {
  const start = Symbol('stage initialized');
  let observing = false;
  const clock = new ScriptedClock();
  let waits = 0;
  let presented = 0;
  let entryTurns = 0;
  let tones = 0;
  let menuTurns;

  const game = createGame({
    artwork,
    font,
    randomInteger: () => 0,
    clock,
    speaker: {
      ...NO_OUTPUT,
      playTones: () => {
        tones += Number(observing);
      },
    },
    renderer: {
      render() {
        if (observing) {
          assert.ok(++presented < 240, 'display returned within its frame budget');
        }
      },
    },
    onBoundary(name, current) {
      if (name === 'menu.ready') {
        menuTurns ??= 0;
      }

      if (name === 'frame.after' && menuTurns !== undefined && ++menuTurns === TURNS_BEFORE_START) {
        current.keyboard.press('Digit3', '3');
      }

      if (name === 'stage.enter') {
        throw start;
      }

      // Answer after a moment of peace. An earlier attack is still part of the fight.
      if (observing && name === 'high-score.key' && ++entryTurns === ANSWER_TURN) {
        if (scenario.held) {
          current.keyboard.press('Numpad5');
        } else {
          current.keyboard.press('Enter', '\r');
          current.keyboard.release('Enter');
        }
      }

      if (observing && name === 'frame.after' && waits === scenario.fireAt) {
        current.keyboard.press('Numpad5');
      }
    },
  });

  await assert.rejects(game.run(), (error) => error === start);
  observing = true;
  const startTick = clock.tick;

  if (scenario.attract) {
    useMode(game, 0);
    game.session.demoMillisecondsLeft = scenario.attract * STEP_MS;
  }

  const session = game.session;

  const score = scenario.ranked ? 0x34_5678 : 0;

  setScore(session.active, score);
  const wait = game.wait.bind(game);

  game.wait = (milliseconds) => {
    waits++;

    if (waits === scenario.keyAt) {
      game.keyboard.press('Digit1', '1');
      game.keyboard.release('Digit1');
    }

    return wait(milliseconds);
  };

  if (scenario.attract) {
    await game.lobby.finishDemo();
  } else {
    const lowest = game.highScores.rows.at(-1);

    assert.equal(
      await game.highScores.show(game.session.active.score),
      scenario.keyAt ? 'to-menu' : 'continue',
    );
    assert.equal(!game.highScores.rows.includes(lowest), Boolean(scenario.ranked));
  }

  assert.equal(waits, scenario.waits, scenario.name);
  assert.deepEqual(scoreOf(session.active), score);

  return {
    presented,
    elapsed: clock.tick - startTick,
    tones,
    // The original recording expressed the demo countdown in turns.
    attract: Math.round(session.demoMillisecondsLeft / STEP_MS),
  };
}

// Each display uses one clock tick per frame. The digests were taken with the stage card the game shows
// (25 frames): the tune already playing is five frames further on than with the recordings' 30.

// The speaker digest includes the tick of every request.
const expected = {
  'unranked score': {
    frames: 70,
    attract: 0,
  },
  'name entered': {
    frames: 102,
    attract: 0,
  },
  'fire held at name entry': {
    frames: 102,
    attract: 0,
  },
  'menu key during score display': {
    frames: 5,
    attract: 0,
  },
  'full demo exit': {
    frames: 170,
    attract: 170,
  },
  'demo expires inside the table': {
    frames: 172,
    attract: 186,
  },
  'menu key inside nested exit': {
    frames: 4,
    attract: 254,
  },
  'fire during final demo wait': {
    frames: 73,
    attract: 170,
  },
};

for (const scenario of cases) {
  test(`${scenario.name} keeps its pace, over the tune`, async () => {
    const result = await observe(scenario);
    const baseline = expected[scenario.name];

    assert.equal(result.presented, scenario.pictures);
    assert.equal(result.elapsed, baseline.frames);
    assert.equal(result.attract, baseline.attract);
    assert.ok(result.tones > 0, 'the tune plays on');
  });
}
