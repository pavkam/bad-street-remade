import assert from 'node:assert/strict';
import test from 'node:test';
import { FAMILIES } from '../dist/actors/families.js';
import { SoundPriority } from '../dist/actors/sound-priority.js';
import { heldStrike, jump, knockdown, landing, streetTheme } from '../dist/sounds/index.js';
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

  lurker.sound(pounceSound, SoundPriority.jump, 'a test');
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

test('it gives way to a sound of a higher priority and takes over from one of a lower', () => {
  for (const [other, priority, gaveWay] of [
    [jump, SoundPriority.jump, false],
    [heldStrike, SoundPriority.heldStrike, false],
    [knockdown, SoundPriority.finish, false],
    [landing, SoundPriority.footfall, true],
  ]) {
    const { audio, lurker } = lurkerAt(300);

    audio.play(other, priority, 'another sound');
    lurker.sound(pounceSound, SoundPriority.jump, 'a test');
    assert.equal(
      audio.playing,
      gaveWay ? pounceSound : other,
      `the pounce against priority ${priority}`,
    );
  }

  const { audio, lurker } = lurkerAt(300);

  audio.playMusic();
  assert.equal(audio.playing, streetTheme);
  lurker.sound(pounceSound, SoundPriority.jump, 'a test');
  lurker.sound(jump, SoundPriority.jump, 'a test');
  assert.equal(audio.playing, pounceSound, 'an equal one does not interrupt');
  lurker.sound(knockdown, SoundPriority.finish, 'a test');
  assert.equal(audio.playing, knockdown, 'one of a higher priority does');
});

test('the lurker sounds when it pounces', () => {
  const { stage, lurker } = lurkerAt(140);
  const asked = [];

  // A sound of a higher priority may be playing, so what it asks for is watched, not what is heard.
  lurker.sound = (sound) => asked.push(sound);

  for (let tick = 0; tick < 300 && !asked.includes(pounceSound); tick++) {
    stage.update();
  }

  assert.ok(asked.includes(pounceSound), 'it asked for the pounce');
});
