import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { NO_OUTPUT } from '../dist/audio/index.js';
import { synthesizer } from '../dist/audio/synthesizer.js';
import { GameParameters } from '../dist/parameters.js';
import { streetTheme } from '../dist/sounds/index.js';

/** Every pitch and rest of the three parts in five minutes. After a change you mean to make, put the new one here. */
const TUNE = '356deced6d3844fc8ec6976e4d536582b7e7bc05dda831cd448e3f2185c4254d';

test('five minutes of the tune are the notes it was given', () => {
  const heard = [];
  const audio = synthesizer({
    ...NO_OUTPUT,
    playTones: (tones, attacks) => heard.push([...tones, ...attacks]),
    silence: () => heard.push(0),
  });

  audio.enqueue(streetTheme, GameParameters.clock.musicRate);
  audio.playMusic();
  audio.timer(0)(300_000);

  assert.ok(heard.length > 4000);
  assert.equal(createHash('sha256').update(JSON.stringify(heard)).digest('hex'), TUNE);
});
