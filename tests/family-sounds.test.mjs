import assert from 'node:assert/strict';
import test from 'node:test';
import { FAMILIES } from '../dist/game/actors/families.js';
import { checkFamilies } from '../dist/game/actors/family-checks.js';
import { SoundCueId } from '../dist/game/audio/sound-cues.js';
import { LURKER_PRESET, POUNCE_CUE } from '../dist/examples/lurker/lurker.js';
import { lurkers, lurkerSounds } from './adapters/lurker-family.mjs';
import { startCast } from './adapters/play-stage.mjs';

// A family brings its own sounds: score files in its folder, each placed like a shipped cue. The shipped
// cues, their order and their scores stay what they are (tests/audio-cues, tests/compiled-score).

const families = [...FAMILIES, lurkers];
const withSounds = (sounds) => ({ ...lurkers, sounds });
const cue = lurkers.sounds.cues[POUNCE_CUE];

function playerOf(list = families) {
  const cast = list === families ? [{ preset: LURKER_PRESET, x: 300 }] : [];

  return startCast({ families: list, cast }).game.audio;
}

test('a family cue is played from its own score, with its own instrument', () => {
  const audio = playerOf();
  const tones = [];
  const speaker = {
    playTone: (hertz) => tones.push(hertz),
    playNoise() {},
    silence() {},
  };

  audio.play(POUNCE_CUE);
  assert.equal(audio.playing, POUNCE_CUE);

  for (let tick = 0; tick < 12; tick++) {
    audio.tick(speaker);
  }

  assert.ok(tones.length > 0, 'the cue sounded');
  assert.ok(Object.hasOwn(lurkerSounds.instruments, 'lurker-growl'), "its patch is the family's");
});

test('a family cue ranks like the shipped cue it names', () => {
  const stronger = [SoundCueId.HeldStrike, SoundCueId.Knockdown];
  const weaker = [SoundCueId.Punch, SoundCueId.Landing, SoundCueId.StreetTheme];

  for (const other of [SoundCueId.Jump, ...stronger, ...weaker]) {
    const audio = playerOf();

    audio.play(other);
    audio.play(POUNCE_CUE);
    assert.equal(
      audio.playing,
      weaker.includes(other) ? POUNCE_CUE : other,
      `the pounce against ${other} (the jump's place: only a weaker cue gives way)`,
    );
  }

  const audio = playerOf();

  audio.play(POUNCE_CUE);
  audio.play(SoundCueId.Jump);
  assert.equal(audio.playing, POUNCE_CUE, 'an equal cue does not interrupt');
  audio.play(SoundCueId.Knockdown);
  assert.equal(audio.playing, SoundCueId.Knockdown, 'a stronger one does');
});

test('the lurker asks for its cue when it pounces', () => {
  const stage = startCast({ families, cast: [{ preset: LURKER_PRESET, x: 140 }] });
  const asked = [];
  const play = stage.game.audio.play.bind(stage.game.audio);

  stage.game.audio.play = (name) => {
    asked.push(name);
    play(name);
  };

  for (let tick = 0; tick < 300 && !asked.includes(POUNCE_CUE); tick++) {
    stage.update();
  }

  assert.ok(asked.includes(POUNCE_CUE), 'it asked for the pounce');
});

test('a game without the family has the shipped cues only', () => {
  const audio = playerOf(FAMILIES);

  assert.throws(() => audio.play(POUNCE_CUE), /lurker-pounce/);
});

test('the game stops on a family cue it cannot place or that clashes', () => {
  for (const [sounds, message] of [
    [
      { cues: { [SoundCueId.Jump]: { ...cue, score: { ...cue.score, name: SoundCueId.Jump } } } },
      /already a shipped cue/,
    ],
    [{ cues: { [POUNCE_CUE]: { ...cue, like: 'whistle' } } }, /placed like 'whistle'/],
    [
      { cues: { [POUNCE_CUE]: { ...cue, score: { ...cue.score, name: 'other' } } } },
      /holds the score of 'other'/,
    ],
    [{ ...lurkers.sounds, instruments: { 'low-jump': {} } }, /instrument 'low-jump'/],
  ]) {
    assert.throws(() => checkFamilies([...FAMILIES, withSounds(sounds)]), message);
  }

  const twin = { ...lurkers, kinds: {}, spawns: {}, hits: {}, names: {}, pictures: {} };

  assert.throws(
    () => checkFamilies([...FAMILIES, lurkers, twin]),
    /already another family's|already a shipped|another family's/,
  );
});
