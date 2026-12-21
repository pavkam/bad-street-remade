import assert from 'node:assert/strict';
import test from 'node:test';
import { patchMs, renderPatch } from '../dist/audio/percussion.js';
import { NO_OUTPUT } from '../dist/audio/index.js';
import { synthesizer } from '../dist/audio/synthesizer.js';
import { STEPS_PER_TICK } from '../dist/audio/time.js';
import { GameParameters } from '../dist/parameters.js';
import { percussion } from '../dist/sounds/effects/index.js';
import * as sounds from '../dist/sounds/index.js';

const RATE = 48000;
const percussive = Object.entries(sounds).filter(([, sound]) => sound.patch);
/** A fighting sound is over in a moment. These ones are longer, in milliseconds. */
const LONGER_MS = { knockdown: 3200, recovery: 1500, fuseImpact: 1800 };

test('every percussive sound renders the same samples each time, whatever chance does', (t) => {
  assert.ok(percussive.length >= 16);
  const first = percussive.map(([, { patch }]) => renderPatch(patch, RATE));

  t.mock.method(Math, 'random', () => assert.fail('a sound drew from the game chance'));

  for (const [index, [name, { patch }]] of percussive.entries()) {
    assert.deepEqual(renderPatch(patch, RATE), first[index], name);
  }
});

test('every percussive sound is short, in range and starts and ends without a click', () => {
  for (const [name, { patch }] of percussive) {
    const samples = renderPatch(patch, RATE);
    const peak = samples.reduce((most, sample) => Math.max(most, Math.abs(sample)), 0);

    assert.ok(patchMs(patch) <= (LONGER_MS[name] ?? 750), `${name} is short`);
    assert.ok(peak > 0.1 && peak <= 1, `${name} peaks at ${String(peak)}`);
    assert.ok(Math.abs(samples[0]) < 0.02, `${name} starts from silence`);
    assert.ok(Math.abs(samples.at(-1)) < 0.02, `${name} ends in silence`);
  }
});

function listen() {
  const heard = [];
  const audio = synthesizer({
    ...NO_OUTPUT,
    playPatch: (patch) => heard.push(['play', patch]),
    stopPatch: (patch) => heard.push(['stop', patch]),
    stopPatches: () => heard.push(['stop all']),
  });

  audio.enqueue(sounds.streetTheme);
  audio.playMusic();

  return { audio, heard };
}

test('percussive sounds mix: none is dropped, and the music and selection stay', () => {
  const { audio, heard } = listen();

  audio.play(sounds.leap, 4, 'a leap');
  audio.play(sounds.punch, 0, 'a punch during the leap');
  audio.play(sounds.punch, 0, 'and another');

  assert.deepEqual(
    heard.map(([, patch]) => patch),
    [sounds.leap.patch, sounds.punch.patch, sounds.punch.patch],
  );
  assert.equal(audio.playing, sounds.streetTheme);
});

test('a loop rings once while it is asked for and ends when stopped or forgotten', () => {
  const { audio, heard } = listen();
  const { patch } = sounds.heldStrike;

  for (let tick = 0; tick < 24; tick++) {
    if (tick % 4 === 0) {
      audio.play(sounds.heldStrike, 8, 'still holding');
    }

    audio.tick();
  }

  assert.deepEqual(heard, [['play', patch]]);
  audio.stop(sounds.heldStrike);
  assert.deepEqual(heard.at(-1), ['stop', patch]);

  heard.length = 0;
  audio.play(sounds.heldStrike, 8, 'a move that is then cut off');

  for (let tick = 0; tick < 10; tick++) {
    audio.tick();
  }

  assert.deepEqual(heard, [
    ['play', patch],
    ['stop', patch],
  ]);
});

test('the sound switch stops the percussion and holds back new strikes', () => {
  const { audio, heard } = listen();

  audio.toggleSound();
  audio.play(sounds.punch, 0, 'muted');
  assert.deepEqual(heard, [['stop all']]);
});

test('at the playing tempo the tune keeps its time under a pitched effect', () => {
  const rate = GameParameters.clock.musicRate;

  /** How many musical steps the tune has taken in six seconds, with an effect along the way. */
  function steps(effect) {
    const audio = synthesizer(NO_OUTPUT);
    let taken = 0;

    audio.enqueue(sounds.streetTheme, rate);
    audio.playMusic();
    const [first] = audio.music;
    const step = first.step.bind(first);

    first.step = () => {
      taken++;
      step();
    };

    const tick = audio.timer(0);

    for (let ms = 1; ms <= 6000; ms++) {
      if (ms === 1000 && effect) {
        audio.play(effect, 5, 'mid phrase');
      }

      tick(ms);
    }

    assert.equal(audio.playing, sounds.streetTheme);

    return taken;
  }

  const alone = steps();

  for (const name of ['grannyProjectile', 'extraLife']) {
    const under = steps(sounds[name]);

    // Within two ticks of the theme, whichever way the effect's ticks fell.
    assert.ok(Math.abs(under - alone) <= 2 * STEPS_PER_TICK, `${name}: ${under} of ${alone}`);
  }
});

test('bad patch data fails before a fight', () => {
  const layer = { wave: 'sine', hz: 100, level: 1, decayMs: 100 };

  percussion({ layers: [layer] });

  for (const invalid of [
    { wave: 'brass' },
    { hz: 0 },
    { hz: undefined },
    { level: -1 },
    { decayMs: 0 },
    { decayMs: 9000 },
    { drive: 0 },
    { pan: 1 },
    { filter: { type: 'notch', hz: 100 } },
    { filter: { type: 'lowpass', hz: -1 } },
  ]) {
    assert.throws(() => percussion({ layers: [{ ...layer, ...invalid }] }), /./);
  }

  assert.throws(() => percussion({ layers: [] }), /layer/);
  assert.throws(() => percussion({ layers: [layer], gainDb: 30 }), /decibels/);
});
