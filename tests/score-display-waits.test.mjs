import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { withFrozenStageCard } from './adapters/recorded/frozen-stage-card.mjs';
import { Game } from '../dist/game/game.js';
import { BrowserKeyboard } from '../dist/keyboard/browser-keyboard.js';
import { scoreOf, setScore, useMode } from './adapters/session-probe.mjs';
import { BUNDLED_ARTWORK } from '../dist/artwork/bundled-artwork.js';

const artwork = BUNDLED_ARTWORK;
const cases = [
  { name: 'unranked score', waits: 70 },
  { name: 'name entered', ranked: true, waits: 89 },
  { name: 'fire held at name entry', ranked: true, held: true, waits: 0 },
  { name: 'menu key during score display', keyAt: 6, waits: 6 },
  { name: 'full demo exit', attract: 240, waits: 170 },
  { name: 'demo expires inside the table', attract: 2, waits: 172 },
  { name: 'menu key inside nested exit', attract: 2, keyAt: 5, waits: 5 },
  { name: 'fire during final demo wait', attract: 240, fireAt: 73, waits: 73 },
];

async function observe(scenario) {
  const start = Symbol('stage initialized');
  const sound = createHash('sha256');
  let observing = false;
  let tick = 0;
  let startTick = 0;
  let waits = 0;
  let presented = 0;
  let tones = 0;
  const notes = (kind, value) => {
    if (observing) {
      sound.update(JSON.stringify([tick - startTick, kind, value]));
      tones += Number(kind === 'tone');
    }
  };

  const game = new Game(
    { artwork },
    {
      randomInteger: () => 0,
      clock: { readTick: () => tick, waitForNextTick: async () => ++tick },
      keyboard: new BrowserKeyboard(),
      speaker: {
        playTone: (hz) => notes('tone', hz),
        playNoise: ({ milliseconds }) => notes('noise', milliseconds),
        silence: () => notes('silence'),
      },
      async waitMilliseconds() {},
      async yieldInput() {
        assert.fail('unexpected input stall');
      },
      present() {
        if (observing) {
          assert.ok(++presented < 240, 'display returned within its frame budget');
        }
      },
      onBoundary(name, current) {
        if (name === 'menu.ready') {
          current.keyboard.press('Digit3', '3');
        }

        if (name === 'stage.enter') {
          throw start;
        }

        if (observing && name === 'high-score.key') {
          current.keyboard.press('Enter', '\r');
          current.keyboard.release('Enter');
        }

        if (
          observing &&
          name === 'frame.after' &&
          ((scenario.held && presented === 1) || waits === scenario.fireAt)
        ) {
          current.keyboard.press('Numpad5');
        }
      },
    },
  );

  withFrozenStageCard(game);

  await assert.rejects(game.run(), (error) => error === start);
  observing = true;
  startTick = tick;

  if (scenario.attract) {
    useMode(game, 0);
    game.session.pollsLeft = scenario.attract;
  }

  const session = game.session;

  const score = scenario.ranked ? 0x34_5678 : 0;

  setScore(session.active, score);
  const wait = game.waitFrames.bind(game);

  game.waitFrames = (frames) => {
    waits++;

    if (waits === scenario.keyAt) {
      game.keyboard.press('Digit1', '1');
      game.keyboard.release('Digit1');
    }

    return wait(frames);
  };

  if (scenario.attract) {
    await game.demo.finish();
  } else {
    const lowest = game.highScores.rows.at(-1);

    assert.equal(
      await game.highScoreScreen.run(game.session.active.score),
      scenario.keyAt ? 'to-menu' : 'continue',
    );
    assert.equal(!game.highScores.rows.includes(lowest), Boolean(scenario.ranked));
  }

  assert.equal(waits, scenario.waits, scenario.name);
  assert.deepEqual(scoreOf(session.active), score);

  return {
    presented,
    elapsed: tick - startTick,
    tones,
    sound: sound.digest('base64'),
    // Only the demo counts its polls.
    attract: session.pollsLeft ?? 0,
  };
}

// Each display used one clock tick per frame on the reference tape (512ea48).

// The speaker digest includes the tick of every request.
const expected = {
  'unranked score': {
    frames: 70,
    attract: 0,
    sound: 'G/PeLzyhPEWdnC22LcXF0vV60A6woCsEcNbP2jZL2y8=',
  },
  'name entered': {
    frames: 91,
    attract: 0,
    sound: 'SKFwlLtkhTpSE8yJGLwPaK8MjMF+KnHxlUgi9aiTjPw=',
  },
  'fire held at name entry': {
    frames: 2,
    attract: 0,
    sound: '2vajVIQTK1JczCLT59LgntP+EqTIgmlvV1i107mQUo4=',
  },
  'menu key during score display': {
    frames: 5,
    attract: 0,
    sound: 'WvAc7+gPqXBrzMGAY4zJQun5NfpH4qmd354H604tKTQ=',
  },
  'full demo exit': {
    frames: 170,
    attract: 170,
    sound: 'r5SbKlivTBi/s0O7ZLn05lqGuclFA9joioXFPso+JeE=',
  },
  'demo expires inside the table': {
    frames: 172,
    attract: 186,
    sound: 'E4JCEQFifJEmwNn4o76dw7VisYnVWNBqILrZbWNoyO8=',
  },
  'menu key inside nested exit': {
    frames: 4,
    attract: 254,
    sound: 'LWlNwuV7DwavYE3kdCcOuIVTuIAuYN1V619SIwMrOdI=',
  },
  'fire during final demo wait': {
    frames: 73,
    attract: 170,
    sound: 'I0PHkaqUIdjUgOrfGsmNvSWnQendVU098EajWRdbYXU=',
  },
};

for (const scenario of cases) {
  test(`${scenario.name} preserves display pacing and sound`, async () => {
    const result = await observe(scenario);
    const baseline = expected[scenario.name];

    assert.equal(result.presented, baseline.frames);
    assert.equal(result.elapsed, baseline.frames);
    assert.equal(result.attract, baseline.attract);
    assert.ok(result.tones > 0);
    assert.equal(result.sound, baseline.sound, 'timed speaker requests');
  });
}
