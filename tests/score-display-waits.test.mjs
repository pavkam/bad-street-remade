import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { withFrozenStageCard } from './adapters/recorded/frozen-stage-card.mjs';
import { BadstrGame } from '../dist/game/controller.js';
import { scoreOf, setScore } from './adapters/session-probe.mjs';
import { BUNDLED_ARTWORK } from '../dist/resources.js';
import { PROFILES } from './graphics.mjs';

const artwork = BUNDLED_ARTWORK;
// The recorded digests were taken with the original's BIOS video mode numbers.
const BIOS_MODES = { cga: 4, splash: 6, ega: 13 };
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

async function observe(graphics, scenario) {
  const start = Symbol('stage initialized');
  const frames = createHash('sha256');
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

  const game = new BadstrGame(artwork, {
    graphics,
    randomInteger: () => 0,
    clock: { readTick: () => tick, waitForNextTick: async () => ++tick },
    speaker: {
      playTone: (hz) => notes('tone', hz),
      playNoise: (ms) => notes('noise', ms),
      silence: () => notes('silence'),
    },
    async waitMilliseconds() {},
    async yieldInput() {
      assert.fail('unexpected input stall');
    },
    present(video, mode) {
      if (observing) {
        frames.update(JSON.stringify([tick - startTick, BIOS_MODES[mode]]));
        frames.update(mode === 'ega' ? video : packCgaBanks(video));
        assert.ok(++presented < 240, 'display returned within its frame budget');
      }
    },
    onBoundary(name, current) {
      if (name === 'menu.ready') {
        current.keyboard.press('Digit4', '4');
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
  });

  withFrozenStageCard(game);

  await assert.rejects(game.run(), (error) => error === start);
  observing = true;
  startTick = tick;
  const session = game.components.session;

  if (scenario.attract) {
    session.mode = { kind: 'attract' };
    game.attract.pollsLeft = scenario.attract;
  }

  const score = scenario.ranked ? 0x34_5678 : 0;

  setScore(session.active, score);
  const wait = game.waitWithSceneUpdates.bind(game);

  game.waitWithSceneUpdates = (delay) => {
    waits++;

    if (waits === scenario.keyAt) {
      game.keyboard.press('Digit1', '1');
      game.keyboard.release('Digit1');
    }

    return wait(delay);
  };

  if (scenario.attract) {
    await game.attract.finish();
  } else {
    assert.deepEqual(await game.components.highScores.runHighScoreScreen(game.highScores), {
      returnToMenu: Boolean(scenario.keyAt),
      inserted: Boolean(scenario.ranked),
    });
  }

  assert.equal(waits, scenario.waits, scenario.name);
  assert.deepEqual(scoreOf(session.active), score);

  return {
    presented,
    elapsed: tick - startTick,
    tones,
    pixels: frames.digest('base64'),
    sound: sound.digest('base64'),
    attract: game.attract.pollsLeft,
  };
}

// Each display used one clock tick per frame on the reference tape (512ea48).
// The frozen digests are of CGA display memory: two interleaved banks of four pixels a byte.
function packCgaBanks(pixels) {
  const memory = new Uint8Array(16384);

  for (let y = 0; y < 200; y++) {
    for (let byte = 0; byte < 80; byte++) {
      const first = y * 320 + byte * 4;

      memory[Math.floor(y / 2) * 80 + (y % 2) * 8192 + byte] =
        (pixels[first] << 6) |
        (pixels[first + 1] << 4) |
        (pixels[first + 2] << 2) |
        pixels[first + 3];
    }
  }

  return memory;
}

// Pixel and speaker digests include the timestamp of every presentation or request.
const expected = {
  'unranked score': {
    frames: 70,
    attract: 0,
    sound: 'G/PeLzyhPEWdnC22LcXF0vV60A6woCsEcNbP2jZL2y8=',
    cga: '7738BA+ZEKlYtGeAuQ1ysK42mANB2eKR6u0Zt373pIw=',
    ega: 'vGadA+pX5oHt0JWfKowfKzo769OW1SFmDi8BCsjNl/0=',
  },
  'name entered': {
    frames: 91,
    attract: 0,
    sound: 'SKFwlLtkhTpSE8yJGLwPaK8MjMF+KnHxlUgi9aiTjPw=',
    cga: 'McqrDuWcwUr9UEdzSBGK81+CenKrjhbK/m6tT8hBAKA=',
    ega: 'vkuzx97orenOXxL2Fz6v44KryDVy/f7K0Or9V5oHlKo=',
  },
  'fire held at name entry': {
    frames: 2,
    attract: 0,
    sound: '2vajVIQTK1JczCLT59LgntP+EqTIgmlvV1i107mQUo4=',
    cga: 'RGp8eCxt6W1/CmzfRDLdOeQ4JuwgSQW87bCANMSG7yo=',
    ega: 'ZhLJ8wWRKFKRQ9qOzYRmjUmWMmzEMJ49yiCHq5o2iE4=',
  },
  'menu key during score display': {
    frames: 5,
    attract: 0,
    sound: 'WvAc7+gPqXBrzMGAY4zJQun5NfpH4qmd354H604tKTQ=',
    cga: 'ovQdtMwX/IdMa998QrwRikJTQtAuIw8+D7jcxlxH768=',
    ega: 'fJm9FVmnF+HdBSdUMRP+UfvdeHhWCg2wV000Ha+ldcI=',
  },
  'full demo exit': {
    frames: 170,
    attract: 170,
    sound: 'r5SbKlivTBi/s0O7ZLn05lqGuclFA9joioXFPso+JeE=',
    cga: '0rfJhENqkts6V609qPddn8aTKOnQ8mrcfNEq7zkWcMo=',
    ega: 'ynaQrSro4av9SK+58KtOhgnKgh8sH4Y/w4d/5oe9Z/s=',
  },
  'demo expires inside the table': {
    frames: 172,
    attract: 186,
    sound: 'E4JCEQFifJEmwNn4o76dw7VisYnVWNBqILrZbWNoyO8=',
    cga: 's5ArHqUonJHIlrNvpIZvSzIrC0R1LDwTqTbpp51vFsw=',
    ega: 'ilzt0IXIcFO2s6TTqO4AyOLcSfvaUCjzmqqJG3ZaafE=',
  },
  'menu key inside nested exit': {
    frames: 4,
    attract: 254,
    sound: 'LWlNwuV7DwavYE3kdCcOuIVTuIAuYN1V619SIwMrOdI=',
    cga: 'EBNn7wZD54sTTLwqUm8HGJcjvicBq63T+4rIpDFyJJQ=',
    ega: 'MGxSDwyIvCYxwCTBJaPdA88uwOyZWhmAY0q8j741ymw=',
  },
  'fire during final demo wait': {
    frames: 73,
    attract: 170,
    sound: 'I0PHkaqUIdjUgOrfGsmNvSWnQendVU098EajWRdbYXU=',
    cga: 'CX93+vMu/VQXsH4N+0UnZwMA9ZDa/doz1ghVADb/4dM=',
    ega: 'Xvgmi1CszKNuFu+a/Ax0V1vIRN+OpuMyOwNfYOm6tTk=',
  },
};

for (const graphics of PROFILES) {
  for (const scenario of cases) {
    test(`${graphics}: ${scenario.name} preserves display pacing and sound`, async () => {
      const result = await observe(graphics, scenario);
      const baseline = expected[scenario.name];

      assert.equal(result.presented, baseline.frames);
      assert.equal(result.elapsed, baseline.frames);
      assert.equal(result.attract, baseline.attract);
      assert.ok(result.tones > 0);
      assert.equal(result.pixels, baseline[graphics], 'timed presentations');
      assert.equal(result.sound, baseline.sound, 'timed speaker requests');
    });
  }
}
