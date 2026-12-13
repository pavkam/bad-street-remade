import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parentPort, workerData } from 'node:worker_threads';
import { digest, namedState, originalPixels, recordPresentation } from './projection.mjs';
import { observe } from './tap.mjs';

const { root, scenarioId } = workerData;
const tagged = (path) => pathToFileURL(join(root, path)).href;
const json = (path) => JSON.parse(readFileSync(join(root, path), 'utf8'));
const originalRecorder = tagged('tests/replays/capture-original.mjs');
const timingRecorder = tagged('tests/replays/controller.mjs');
const tap = new URL('./tap.mjs', import.meta.url).href;
const { scenarios } = await import(tagged('tests/replays/scenarios.mjs'));
const karate = json('tests/fixtures/karate-followup.json');
const fixtures = { ...json('tests/replays/expected.json'), [karate.id]: karate };
const browserFrames = json('tests/browser-e2e/baseline.json');
const { BrowserGame } = await import(tagged('dist/game.js'));
const profiles = ['cga', 'ega'];
const tapes = [...scenarios, karate];
const selected = tapes.filter((tape) => !scenarioId || tape.id === scenarioId);

assert.equal(tapes.length, 23);
assert.equal(new Set(tapes.map((tape) => tape.id)).size, 23);
assert.ok(selected.length, `unknown tape ${scenarioId}`);
const routes = selected.flatMap((tape) => profiles.map((profile) => ({ tape, profile })));
const records = {};
let originalCount = 0;

// The tagged recorder samples readVideo at 0658 after the 7AE7 render and
// suppresses repeat visits during interrupt returns. Its driver still checks
// the original raw CGA/EGA, state and RNG goldens for *every* observed interval.
observe.original = (graphics) => {
  const { tape, profile } = routes[originalCount++];
  const label = `${tape.id}/${profile}`;

  assert.equal(graphics, profile, label);
  const intervals = [];
  const pixels = digest();
  const state = digest();
  const rgba = new Uint8Array(320 * 200 * 4);
  let frame = 0;

  records[label] = { intervals };

  return (game, bios, video) => {
    const s = game.state;
    const slots = Array.from({ length: 5 }, (_, slot) => {
      const role = s.entityRole.get(slot);

      return role === 255
        ? null
        : [
            role,
            s.entityHealth.get(slot),
            s.entityXLow.get(slot) + 256 * s.entityXHigh.get(slot),
            s.entityY.get(slot),
            s.entityFacing.get(slot),
            s.entityAnimationFrame.get(slot),
            s.entityRenderedFrame.get(slot),
          ];
    });

    // 1000:7620 is the active player's checkpoint in the original data segment.
    state.event(
      namedState([
        s.stageVariant.value,
        game.memory.read8(0x1000, 0x7620),
        s.activeLives.value,
        s.stageCompletionCountdown.value,
        s.activePlayerOrdinal.value,
        ...[0, 1, 2].map((i) => s.scoreBytes.get(i)),
        ...[0, 1, 2].map((i) => s.stageTimeDigits.get(i)),
        s.worldColumn.value,
        ...slots,
      ]),
    );
    pixels.bytes(originalPixels(video, bios, rgba));
    frame++;

    if (frame % 32 === 0 || frame === tape.frames) {
      intervals.push({ frame, state: state.finish(), pixels: pixels.finish() });
    }
  };
};

// Install a read-only tap on the two imports in the tagged recorders. All other
// imports, including the underlying scene and game factories, resolve normally.
// This worker owns its module cache and terminates after a single recording.
registerHooks({
  resolve(specifier, context, next) {
    if (
      (context.parentURL === originalRecorder && specifier === '../scene-reference.mjs') ||
      (context.parentURL === timingRecorder && specifier === '../../dist/game/controller.js')
    ) {
      return { url: tap, shortCircuit: true };
    }
    return next(specifier, context);
  },
});
await import(originalRecorder);
assert.equal(originalCount, routes.length, 'incomplete original replay');
const { replay } = await import(timingRecorder);

// Exercise the frozen BrowserGame.present method through its putImageData call.
// These DOM stand-ins only receive pixels and dimensions. They perform no decoding.
globalThis.window = new EventTarget();
globalThis.ImageData = class {
  constructor(data, width, height) {
    Object.assign(this, { data, width, height });
  }
};

for (const { tape, profile } of routes) {
  const label = `${tape.id}/${profile}`;
  const { intervals } = records[label];
  const fixture = fixtures[tape.id];
  const presentations = digest();
  const nativePixels = digest();
  const canvas = new EventTarget();
  let tick = 0;
  let lastPixels;
  let displayed = 0;
  let draws = 0;
  let completed = 0;

  canvas.getContext = () => ({
    putImageData({ width, height, data }, x, y) {
      assert.deepEqual([width, height, x, y], [canvas.width, canvas.height, 0, 0], label);
      assert.equal(data.length, width * height * 4, label);
      recordPresentation(presentations, tick, { width, height, data });
      if (displayed < 2) {
        const expected = displayed === 0 ? browserFrames.splash : browserFrames[profile].title;
        assert.equal(
          createHash('sha256').update(data).digest('hex'),
          expected,
          `${label} frozen splash/title`,
        );
      }
      displayed++;
      lastPixels = data;
    },
  });
  const browser = new BrowserGame({ canvas, start: new EventTarget() });

  observe.presentation = (now, video, mode) => {
    tick = now;
    browser.present(video, mode);
  };

  await replay(
    tape,
    profile,
    (frame, limit, where) => {
      const next = fixture.random[draws++];
      assert.ok(next, where);
      assert.deepEqual([frame, limit], next.slice(0, 2), where);
      return next[2];
    },
    (sample, where) => {
      const historical = fixture.intervals[completed];
      const original = intervals[completed++];

      assert.equal(original.frame, sample.frame, where);
      assert.equal(sample.state, historical.state, `${where} frozen game state`);
      assert.equal(sample.pixels, historical[profile].pixels, `${where} frozen raw pixels`);
      // The original Level 6 karate fixture covers RNG, raw pixels and state only.
      if (tape.id !== karate.id) {
        assert.equal(sample.tick, historical.tick, `${where} frozen clock`);
        assert.equal(
          sample.presentations,
          historical[profile].presentations,
          `${where} frozen raw presentations`,
        );
        assert.equal(sample.audio, historical.audio, `${where} frozen speaker`);
      }
      assert.equal(
        nativePixels.finish(),
        original.pixels,
        `${where} frozen Canvas versus x86 gameplay RGBA`,
      );
      Object.assign(original, {
        tick: sample.tick,
        presentations: presentations.finish(),
        audio: sample.audio,
      });
    },
    () => {
      nativePixels.bytes(lastPixels);
    },
  );
  assert.ok(displayed >= 2, label);
  assert.equal(draws, fixture.random.length, label);
  assert.equal(completed, fixture.intervals.length, label);
  assert.equal(completed, intervals.length, label);
  assert.equal(intervals.at(-1).frame, tape.frames, label);
  await browser.dispose();
}

parentPort.postMessage({ version: 1, records });
