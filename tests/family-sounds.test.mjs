import assert from 'node:assert/strict';
import test from 'node:test';
import { FAMILIES } from '../dist/actors/families.js';
import { heldStrike } from '../dist/sounds/held-strike.js';
import { jump } from '../dist/sounds/jump.js';
import { knockdown } from '../dist/sounds/knockdown.js';
import { landing } from '../dist/sounds/landing.js';
import { streetTheme } from '../dist/sounds/street-theme.js';
import { refreshed } from './adapters/audio-cue.mjs';
import { LURKER_PRESET, lurkers, pounceSound } from './adapters/lurker-family.mjs';
import { startCast } from './adapters/play-stage.mjs';

// An enemy of an example brings its own sound, a module value like the shipped ones: nothing registers it.

const families = [...FAMILIES, lurkers];

function lurkerAt(x) {
  const stage = startCast({ families, cast: [{ preset: LURKER_PRESET, x }] });
  const lurker = [...stage.game.slots.inUse()].find(({ role }) => role === LURKER_PRESET);

  return { stage, audio: stage.game.audio, lurker: stage.game.actors.of(lurker) };
}

test("an enemy's own sound is played from its own notes", () => {
  const { audio, lurker } = lurkerAt(300);
  const tones = [];

  lurker.sound(pounceSound);
  assert.equal(audio.playing, pounceSound);

  for (let tick = 0; tick < 12; tick++) {
    audio.step();
    audio.step();
    tones.push(refreshed(audio).frequencyHz);
  }

  assert.ok(
    tones.some((hertz) => hertz !== null),
    'it sounded',
  );
});

test('it gives way to a stronger sound and takes over from a weaker one', () => {
  for (const [other, gaveWay] of [
    [jump, false],
    [heldStrike, false],
    [knockdown, false],
    [landing, true],
    [streetTheme, true],
  ]) {
    const { audio, lurker } = lurkerAt(300);

    audio.playEffect(other);
    lurker.sound(pounceSound);
    assert.equal(audio.playing, gaveWay ? pounceSound : other, `the pounce against ${other.name}`);
  }

  const { audio, lurker } = lurkerAt(300);

  lurker.sound(pounceSound);
  lurker.sound(jump);
  assert.equal(audio.playing, pounceSound, 'an equal one does not interrupt');
  lurker.sound(knockdown);
  assert.equal(audio.playing, knockdown, 'a stronger one does');
});

test('the lurker sounds when it pounces', () => {
  const { stage, lurker } = lurkerAt(140);
  const asked = [];

  // A stronger sound may be playing, so what it asks for is watched, not what is heard.
  lurker.sound = (sound) => asked.push(sound);

  for (let tick = 0; tick < 300 && !asked.includes(pounceSound); tick++) {
    stage.update();
  }

  assert.ok(asked.includes(pounceSound), 'it asked for the pounce');
});
