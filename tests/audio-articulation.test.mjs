import assert from 'node:assert/strict';
import test from 'node:test';
import { glideTo, hold, NO_OUTPUT, play, rest, track } from '../dist/audio/index.js';
import { synthesizer } from '../dist/audio/synthesizer.js';

/** The attack marks that each mix of the music hands to the speaker. */
function marks(instructions, ticks) {
  const heard = [];
  const audio = synthesizer({
    ...NO_OUTPUT,
    playTones: (hertz, voicing, attacks) => heard.push(attacks?.[0]),
    silence: () => heard.push('quiet'),
  });

  audio.enqueue(
    track([
      function* () {
        yield* instructions;
      },
    ]),
  );
  audio.playMusic();

  for (let tick = 0; tick < ticks; tick++) {
    audio.tick();
  }

  return heard;
}

test('a repeated note strikes again and a held one does not', () => {
  assert.deepEqual(marks([play('C4', 111), play('C4', 111, { legato: true })], 4), [
    true,
    false,
    true,
    false,
  ]);
  assert.deepEqual(marks([play('C4', 111, { legato: true }), hold(111)], 4), [
    true,
    false,
    false,
    'quiet',
  ]);
});

test('a slur carries one note into the next without striking it', () => {
  const vibrato = { depth: 30, periodMs: 222 };

  assert.deepEqual(
    marks([play('A#4', 111, { vibrato, legato: true }), glideTo('C5', 111, { vibrato })], 4),
    [true, false, false, false],
  );
});

test('a new note after a rest is marked like any other', () => {
  assert.deepEqual(marks([play('C4', 111, { legato: true }), rest(111), play('E4', 111)], 5), [
    true,
    false,
    'quiet',
    'quiet',
    true,
  ]);
});
