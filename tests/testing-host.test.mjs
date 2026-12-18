import { image } from '../dist/rendering/index.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { surface } from '../dist/rendering/surface.js';
import { RecordingRenderer } from '../dist/testing/recording-renderer.js';
import { ScriptedClock } from '../dist/testing/scripted-clock.js';
import { StopRun } from '../dist/testing/stop-run.js';
import { testHost } from '../dist/testing/test-host.js';

test('a scripted clock moves one tick a wait and refuses a wait on another tick', async () => {
  const waited = [];
  const clock = new ScriptedClock(5, (tick) => waited.push(tick));

  assert.equal(await clock.waitForNextTick(5), 6);
  await clock.waitMilliseconds(80);
  await assert.rejects(clock.waitMilliseconds(0), /input outside the scenario/);
  assert.equal(clock.readTick(), 6);
  assert.deepEqual(waited, [5]);
  assert.throws(() => clock.waitForNextTick(5), RangeError);
});

test('a recording speaker keeps what it was asked, in order, with the tick of each request', async () => {
  const noises = [];
  const { clock, speaker } = testHost({ onNoise: (milliseconds) => noises.push(milliseconds) });

  await speaker.activate();
  speaker.playTones([440, 0, 660]);
  await clock.waitForNextTick(0);
  speaker.playNoise({ milliseconds: 80 });
  speaker.silence();
  await speaker.close();
  assert.deepEqual(speaker.requests, [
    { tick: 0, kind: 'tones', frequenciesHz: [440, 0, 660] },
    { tick: 1, kind: 'noise', milliseconds: 80 },
    { tick: 1, kind: 'silence' },
  ]);
  assert.deepEqual(noises, [80]);
});

test('a renderer counts pictures, keeps copies when asked and refuses more than its budget', () => {
  const picture = image({ width: 1, height: 1, pixels: new Uint32Array([7]) });
  const keeping = new RecordingRenderer(2, true);

  keeping.render(picture);
  picture.pixels[0] = 9;
  keeping.render(picture);
  assert.deepEqual(
    keeping.pictures.map(({ pixels }) => pixels[0]),
    [7, 9],
  );
  assert.throws(() => keeping.render(picture), RangeError);

  const counting = new RecordingRenderer(5);

  counting.render(picture);
  assert.equal(counting.presented, 1);
  assert.deepEqual(counting.pictures, []);
});

test('a boundary observer that answers true stops the run with StopRun', () => {
  const host = testHost({ onBoundary: (boundary) => boundary === 'menu.ready' });

  assert.doesNotThrow(() => host.onBoundary('frame.before', undefined));
  assert.throws(() => host.onBoundary('menu.ready', undefined), StopRun);
});

test('recorded surfaces keep independent image data without live drawing methods', () => {
  const screen = surface({ width: 2, height: 1 });
  const recording = new RecordingRenderer(1, true);
  const { width, height } = screen;
  const pixels = screen.pixels.slice();

  recording.render(screen);
  screen.fill(0xffffff);
  assert.deepEqual(recording.pictures, [image({ width, height, pixels })]);
  assert.deepEqual([...recording.pictures[0].rgbaBytes()], [0, 0, 0, 255, 0, 0, 0, 255]);
});

test('a recording renderer rejects invalid options and counts only accepted pictures', () => {
  assert.throws(() => new RecordingRenderer(-1), RangeError);
  assert.throws(() => new RecordingRenderer(1, 'yes'), TypeError);
  assert.throws(() => new RecordingRenderer(1, true, 42), TypeError);
  const renderer = new RecordingRenderer(1, true);
  const picture = image({ width: 1, height: 1, pixels: Uint32Array.of(0) });

  assert.throws(() => renderer.render({ ...picture, width: 2 }), RangeError);
  assert.equal(renderer.presented, 0);
  renderer.render(picture);
  assert.throws(() => renderer.render(picture), RangeError);
  assert.equal(renderer.presented, 1);
  assert.equal(renderer.pictures.length, 1);
});
