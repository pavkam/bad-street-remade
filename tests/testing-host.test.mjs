import assert from 'node:assert/strict';
import test from 'node:test';
import { RecordingPresenter } from '../dist/testing/recording-presenter.js';
import { ScriptedClock } from '../dist/testing/scripted-clock.js';
import { StopRun } from '../dist/testing/stop-run.js';
import { testHost } from '../dist/testing/test-host.js';

test('a scripted clock moves one tick a wait and refuses a wait on another tick', async () => {
  const waited = [];
  const clock = new ScriptedClock(5, (tick) => waited.push(tick));

  assert.equal(await clock.waitForNextTick(5), 6);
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

test('a presenter counts pictures, keeps copies when asked and refuses more than its budget', () => {
  const picture = { width: 1, height: 1, pixels: new Uint32Array([7]) };
  const keeping = new RecordingPresenter(2, true);

  keeping.present(picture);
  picture.pixels[0] = 9;
  keeping.present(picture);
  assert.deepEqual(
    keeping.pictures.map(({ pixels }) => pixels[0]),
    [7, 9],
  );
  assert.throws(() => keeping.present(picture), RangeError);

  const counting = new RecordingPresenter(5);

  counting.present(picture);
  assert.equal(counting.presented, 1);
  assert.deepEqual(counting.pictures, []);
});

test('a boundary observer that answers true stops the run with StopRun', () => {
  const { environment } = testHost({ onBoundary: (boundary) => boundary === 'menu.ready' });

  assert.doesNotThrow(() => environment.onBoundary('frame.before', undefined));
  assert.throws(() => environment.onBoundary('menu.ready', undefined), StopRun);
});
