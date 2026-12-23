import assert from 'node:assert/strict';
import test from 'node:test';
import { NO_OUTPUT } from '../dist/audio/index.js';
import { synthesizer } from '../dist/audio/synthesizer.js';
import * as sounds from '../dist/sounds/index.js';

// Every effect sounds when it is asked for. The one PC speaker's choosing between sounds is gone.

/** A synthesizer with the theme started, and what it asks of its output. */
function listen() {
  const heard = { played: [], stopped: [], tones: 0 };
  const audio = synthesizer({
    ...NO_OUTPUT,
    play: (cue) => heard.played.push(cue),
    stop: (cue) => heard.stopped.push(cue),
    playTones: () => heard.tones++,
  });

  audio.enqueue(sounds.streetTheme);
  audio.playMusic();

  // Past the pause before the theme's first note.
  while (audio.pause > 0) {
    audio.tick();
  }

  return { audio, heard };
}

const { jump, extraLife, purseThrow, purseSpin, punch, kick, playerDown } = sounds;

test('every cue is asked of the sink at once, over the music and over each other', () => {
  const { audio, heard } = listen();
  const busy = [extraLife, punch, purseThrow, punch, kick, jump, playerDown, purseSpin, jump];

  heard.tones = 0;

  for (const cue of busy) {
    audio.play(cue, 'a busy fight');
  }

  // Without waiting for the next tick, and the second strike of a cue beside the first.
  assert.deepEqual(heard.played, busy);

  for (let tick = 0; tick < 10; tick++) {
    audio.tick();
  }

  assert.equal(heard.tones, 10, 'the tune is mixed on every tick underneath');
  assert.deepEqual(heard.stopped, [], 'none was cut off');
});

test('a menu, a title or a new street starts the tune and leaves the cues ringing', () => {
  const { audio, heard } = listen();

  audio.play(playerDown, 'the last fall');
  audio.play(extraLife, 'a life');
  audio.playMusic();
  audio.enqueue(sounds.streetTheme);
  assert.deepEqual(heard.stopped, []);
});

test('an owner stops its own effect and leaves the others', () => {
  const { audio, heard } = listen();

  audio.play(purseThrow, 'a purse');
  audio.play(jump, 'a jump');
  audio.stop(purseThrow);
  assert.deepEqual(heard.stopped, [purseThrow]);
});

test('the fighting ranks over the long cues, and every cue over the music', () => {
  const ranks = { 1: [], 2: [] };
  // They come again and again, and the music does not dip for each of them.
  const steps = ['ballBounce', 'dogClaws', 'dogLeap', 'dogPaws'];

  for (const [name, sound] of Object.entries(sounds)) {
    const cue = sound.cue ?? sound;

    if (cue !== sounds.streetTheme) {
      assert.equal(cue.duckDb > 0, !steps.includes(name), `${name} turns down what lies under it`);
      ranks[cue.priority].push(name);
    }
  }

  assert.deepEqual(ranks[1].sort(), [
    ...steps,
    'extraLife',
    'fightCloud',
    'jump',
    'motorcycleEngine',
    'playerDown',
    'purseSpin',
    'purseThrow',
  ]);

  for (const name of ['punch', 'kick', 'streetShake']) {
    assert.ok(ranks[2].includes(name), name);
  }
});
