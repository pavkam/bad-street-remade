import assert from 'node:assert/strict';
import test from 'node:test';
import { NO_OUTPUT, play, track } from '../dist/audio/index.js';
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

test('a cue asked for again replaces its own instance, and no other', () => {
  const { audio, heard, tick } = listen();

  audio.play(extraLife, 'a life');
  audio.play(grannyProjectile, 'a purse');

  for (let count = 0; count < 4; count++) {
    tick();
  }

  audio.play(extraLife, 'another life');
  assert.deepEqual(audio.sounding, [grannyProjectile, extraLife]);
  assert.deepEqual(heard.released, [], 'the first chord sounds until the next tick');

  // The old voices close in the very tick that sounds the new ones: the tune stays ducked.
  assert.ok(tick().has(extraLife.voicing));
  assert.deepEqual(heard.released, [extraLife.voicing]);
});

test('a score without instruments closes its earlier voices too', () => {
  const { audio, heard, tick } = listen();
  const beep = track([() => [play('A4', 500)]]);

  audio.play(beep, 'once');
  tick();
  const [voicing] = [...tick()].filter(Boolean);

  audio.play(beep, 'again');
  tick();
  assert.equal(heard.released.length, 1);
  assert.equal(heard.released[0], voicing);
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

test('the long cues, and only those, turn the music down', () => {
  const ducking = Object.entries(sounds)
    .filter(([, sound]) => sound.voicing?.ducksMusic || sound.patch?.ducksMusic)
    .map(([name]) => name);

  assert.deepEqual(ducking.sort(), ['extraLife', 'grannyProjectile', 'grannyTurn', 'heldStrike']);
});
