import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parentPort, workerData } from 'node:worker_threads';
import { digest, namedState, originalPixels, recordPresentation } from './projection.mjs';
import { captureOriginalTape, loadOriginalAssets } from './extra.mjs';
import { createSceneReference as tappedSceneReference, observe } from './tap.mjs';
import { encodeRuns, soundRuns } from '../../../tests/replays/sound-frames.mjs';

const { root, scenarioId, extras = [] } = workerData;
const tagged = (path) => pathToFileURL(join(root, path)).href;
const json = (path) => JSON.parse(readFileSync(join(root, path), 'utf8'));
const originalRecorder = tagged('tests/replays/capture-original.mjs');
const timingRecorder = tagged('tests/replays/controller.mjs');
const presentationBound = '++presented < 2500';
const tap = new URL('./tap.mjs', import.meta.url).href;
const nativeEntry = new URL('./native-entry.mjs', import.meta.url).href;
const { scenarios } = await import(tagged('tests/replays/scenarios.mjs'));
const karate = json('tests/fixtures/karate-followup.json');
const fixtures = { ...json('tests/replays/expected.json'), [karate.id]: karate };
const randomTapes = {};
const browserFrames = json('tests/browser-e2e/baseline.json');
const { BrowserGame } = await import(tagged('dist/game.js'));
const profiles = ['cga', 'ega'];
const tagTapes = [...scenarios, karate];
// Candidate-side tapes (tests/replays/opening-clears.mjs) are recorded on the unmodified original by
// extra.mjs, because the frozen tag only knows its own 23 tapes. They have no frozen baseline for
// the clock, presentations or speaker, exactly like the karate follow-up: those are new recordings
// from the frozen native controller.
const baselineless = new Set([karate.id, ...extras.map((tape) => tape.id)]);
const tapes = [...tagTapes, ...extras];
const selected = tapes.filter((tape) => !scenarioId || tape.id === scenarioId);
const taggedSelected = selected.filter((tape) => tagTapes.includes(tape));
const extraSelected = selected.filter((tape) => extras.includes(tape));

assert.equal(tagTapes.length, 23);
assert.equal(new Set(tapes.map((tape) => tape.id)).size, tapes.length);
assert.ok(selected.length, `unknown tape ${scenarioId}`);
const routes = [...taggedSelected, ...extraSelected].flatMap((tape) =>
  profiles.map((profile) => ({ tape, profile })),
);
const records = {};
// The cue cells and the loop's passes of every tape and profile, frame by frame (sound-frames.mjs).
const sound = {};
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

  const cues = soundRuns();

  records[label] = { intervals };
  sound[label] = cues.runs;

  return (game, bios, video, passes) => {
    // 1000:7631 is the cue selected, 1000:7632 the cue the sound sequencer has started.
    cues.row(game.memory.read8(0x1000, 0x7631), game.memory.read8(0x1000, 0x7632), passes);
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
    if (context.parentURL === timingRecorder && specifier === './scenarios.mjs') {
      // Candidate-side tapes carry their own first-entry fields; every other tape keeps the tag's.
      return { url: nativeEntry, shortCircuit: true };
    }

    if (
      (context.parentURL === originalRecorder && specifier === '../scene-reference.mjs') ||
      (context.parentURL === timingRecorder && specifier === '../../dist/game/controller.js')
    ) {
      return { url: tap, shortCircuit: true };
    }
    return next(specifier, context);
  },
  load(url, context, next) {
    const loaded = next(url, context);

    if (url !== timingRecorder) {
      return loaded;
    }

    // The tag's controller stops a replay after 2500 presentations, a guard against a runaway loop.
    // Deep routes (a death in the last stretch of Level 9, the one-life Level 9 clear of about 4,230 frames) present more frames than that. Only the
    // bound is raised, in the copy this worker loads; the checkout and every recorded value are untouched.
    const source = String(loaded.source);

    assert.ok(source.includes(presentationBound), 'the tag controller presentation bound moved');

    return { ...loaded, source: source.replace(presentationBound, '++presented < 6000') };
  },
});
if (taggedSelected.length) {
  await import(originalRecorder);
}

assert.equal(originalCount, taggedSelected.length * profiles.length, 'incomplete original replay');

// Record each candidate-side tape through the tag's scene reference (pixels, state, random
// requests: the original; clock, presentations, speaker: the tag's controller). The tap
// forwards every rendered frame to the same observer as the tagged recorder.
const originalAssets = extraSelected.length ? loadOriginalAssets(root) : undefined;

for (const tape of extraSelected) {
  const byProfile = Object.fromEntries(
    profiles.map((profile) => [
      profile,
      captureOriginalTape(tappedSceneReference, originalAssets, tape, profile),
    ]),
  );

  assert.deepEqual(
    byProfile.cga.random,
    byProfile.ega.random,
    `${tape.id}: random requests differ`,
  );
  assert.equal(byProfile.cga.intervals.length, byProfile.ega.intervals.length, tape.id);
  randomTapes[tape.id] = byProfile.cga.random;
  fixtures[tape.id] = {
    random: byProfile.cga.random,
    intervals: byProfile.cga.intervals.map((interval, index) => ({
      frame: interval.frame,
      state: interval.state,
      cga: { pixels: interval.pixels },
      ega: { pixels: byProfile.ega.intervals[index].pixels },
    })),
  };
}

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
      if (!baselineless.has(tape.id)) {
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

parentPort.postMessage({
  version: 1,
  records,
  random: randomTapes,
  sound: Object.fromEntries(
    Object.entries(sound).map(([label, runs]) => [label, encodeRuns(runs)]),
  ),
});
