import assert from 'node:assert/strict';
import test from 'node:test';
import { FAMILIES } from '../dist/units/families.js';
import { jump, knockdown } from './audio-cues/retired-cues/index.mjs';
import { lurker, LURKER_PRESET, pounceSound } from './adapters/lurker-family.mjs';
import { startCast } from './adapters/play-stage.mjs';
import { firstOf } from './adapters/street-units.mjs';

// An enemy of an example brings its own sound, a module value like the shipped ones: nothing registers it.

const families = [...FAMILIES, lurker];

function lurkerAt(x) {
  const stage = startCast({ families, cast: [{ preset: LURKER_PRESET, x }] });

  return { stage, audio: stage.game.audio, lurker: firstOf(stage.game, LURKER_PRESET) };
}

test("an enemy's own sound is played from its own notes", () => {
  const { audio, lurker } = lurkerAt(300);
  const tones = [];
  const { output } = audio;
  const playTones = output.playTones.bind(output);

  output.playTones = (hertz, voicing) => {
    // Only an effect's mix comes with instruments.
    if (voicing) {
      tones.push(Math.max(...hertz));
    }

    playTones(hertz, voicing);
  };

  lurker.sound(pounceSound, 'a test');
  assert.deepEqual(audio.sounding, [pounceSound]);

  for (let tick = 0; tick < 12; tick++) {
    audio.tick();
  }

  assert.ok(
    tones.some((hertz) => hertz > 0),
    'it sounded',
  );
});

test('it sounds beside the other sounds, whichever came first', () => {
  const { audio, lurker } = lurkerAt(300);

  audio.playMusic();
  lurker.sound(jump, 'a test');
  lurker.sound(pounceSound, 'a test');
  lurker.sound(knockdown, 'a test');
  assert.deepEqual(audio.sounding, [jump, pounceSound, knockdown]);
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
