import assert from 'node:assert/strict';
import test from 'node:test';
import { NO_OUTPUT } from '../dist/audio/index.js';
import { synthesizer } from '../dist/audio/synthesizer.js';
import * as sounds from '../dist/sounds/index.js';

// Every effect sounds when it is asked for. The one PC speaker's choosing between sounds is gone.

/** A synthesizer with the theme started, and what it asks of its output. */
function listen() {
  const heard = { patches: [], stopped: [], released: [], tones: [] };
  const audio = synthesizer({
    ...NO_OUTPUT,
    playPatch: (patch) => heard.patches.push(patch),
    stopPatch: (patch) => heard.stopped.push(patch),
    releaseEffect: (voicing) => heard.released.push(voicing),
    playTones: (hertz, voicing) => heard.tones.push(voicing),
  });

  audio.enqueue(sounds.streetTheme);
  audio.playMusic();

  // Past the pause before the theme's first note.
  while (audio.pause > 0) {
    audio.tick();
  }

  heard.released.length = 0;

  /** The instruments that sounded in one tick; undefined is the tune. */
  const tick = () => {
    heard.tones.length = 0;
    audio.tick();

    return new Set(heard.tones);
  };

  return { audio, heard, tick };
}

const { jump, extraLife, grannyProjectile, grannyTurn, punch, kick, knockdown } = sounds;

test('overlapping effects all sound, over the music and over each other', () => {
  const { audio, heard, tick } = listen();
  const pitched = [extraLife, grannyProjectile, jump, grannyTurn];

  for (const cue of [extraLife, punch, grannyProjectile, kick, jump, knockdown, grannyTurn]) {
    audio.play(cue, 'a busy fight');
  }

  assert.deepEqual(heard.patches, [punch.patch, kick.patch, knockdown.patch]);
  assert.deepEqual(audio.sounding, pitched);

  // The first tick prepares the voices, the next one has them all beside the tune.
  tick();
  assert.deepEqual(tick(), new Set([undefined, ...pitched.map((cue) => cue.voicing)]));
  assert.deepEqual(heard.released, [], 'none was cut off');
});

test('a cue asked for again sounds beside its earlier instance', () => {
  const { audio, heard, tick } = listen();

  audio.play(extraLife, 'a life');
  tick();
  tick();
  audio.play(extraLife, 'another life');
  tick();
  const voicings = [...tick()].filter(Boolean);

  assert.equal(voicings.length, 2, 'both chords are asked of the sink');
  assert.notEqual(voicings[0], voicings[1], 'each on voices of its own');
  assert.deepEqual(heard.released, [], 'neither is cut off');
  assert.deepEqual(audio.sounding, [extraLife]);

  audio.stop(extraLife);
  assert.deepEqual(heard.released, voicings, 'their owner stops both');
});

test('every strike of a percussive sound is asked of the sink', () => {
  const { audio, heard } = listen();

  audio.play(punch, 'one');
  audio.play(punch, 'two');
  assert.deepEqual(heard.patches, [punch.patch, punch.patch]);
  assert.deepEqual(heard.stopped, []);
});

test('an owner stops its own effect and leaves the others', () => {
  const { audio, heard } = listen();

  audio.play(grannyProjectile, 'a purse');
  audio.play(jump, 'a jump');
  audio.stop(grannyProjectile);
  audio.stop(punch);

  assert.deepEqual(audio.sounding, [jump]);
  assert.deepEqual(heard.released, [grannyProjectile.voicing]);
});

test('the fighting ranks over the long cues, and every cue over the music', () => {
  const ranks = { 1: [], 2: [] };

  for (const [name, sound] of Object.entries(sounds)) {
    const mixing = sound.patch ?? sound.voicing;

    if (mixing) {
      assert.equal(mixing.duckDb > 0, true, `${name} turns down what lies under it`);
      ranks[mixing.priority].push(name);
    }
  }

  assert.deepEqual(ranks[1].sort(), [
    'extraLife',
    'grannyProjectile',
    'grannyTurn',
    'heldStrike',
    'jump',
    'knockdown',
    'recovery',
  ]);
  assert.ok(ranks[2].includes('punch') && ranks[2].includes('kick'));
});
