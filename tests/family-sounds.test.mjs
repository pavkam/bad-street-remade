import assert from 'node:assert/strict';
import test from 'node:test';
import { FAMILIES } from '../dist/units/families.js';
import { NO_OUTPUT } from '../dist/audio/index.js';
import { lurker, LURKER_PRESET, pounceSound } from './adapters/lurker-family.mjs';
import { startCast } from './adapters/play-stage.mjs';
import { firstOf } from './adapters/street-units.mjs';

// An enemy of an example brings its own sound, a module value like the shipped ones: nothing registers it.

const families = [...FAMILIES, lurker];

function lurkerAt(x) {
  const stage = startCast({ families, cast: [{ preset: LURKER_PRESET, x }] });

  return { stage, audio: stage.game.audio, lurker: firstOf(stage.game, LURKER_PRESET) };
}

test("an enemy's own sound is worked out from its own notes and asked of the speaker", () => {
  const heard = [];
  const stage = startCast({
    families,
    cast: [{ preset: LURKER_PRESET, x: 300 }],
    speaker: { ...NO_OUTPUT, play: (cue) => heard.push(cue) },
  });

  firstOf(stage.game, LURKER_PRESET).sound(pounceSound, 'a test');
  assert.deepEqual(heard, [pounceSound]);
  const samples = pounceSound.samples();

  // 167 ms and 333 ms of notes, give or take a tick, and the ring of the filters.
  assert.ok(samples.length > 48000 * 0.45 && samples.length < 48000 * 0.65);
  assert.ok(
    samples.some((sample) => Math.abs(sample) > 0.1),
    'it sounds',
  );
});

test('the lurker sounds when it pounces', () => {
  const { stage, lurker } = lurkerAt(140);
  const asked = [];

  // What it asks for is watched: its own method, not the speaker.
  lurker.sound = (sound) => asked.push(sound);

  for (let tick = 0; tick < 300 && !asked.includes(pounceSound); tick++) {
    stage.update();
  }

  assert.ok(asked.includes(pounceSound), 'it asked for the pounce');
});
