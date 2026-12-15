import assert from 'node:assert/strict';
import test from 'node:test';
import { SoundCueId } from '../dist/game/audio/sound-cues.js';
import { GameComponents } from '../dist/game/components.js';
import { startCue, startedCue } from './adapters/audio-cue.mjs';

// The three ways the game asks for a sound, and how each differs: an effect request (play) needs a
// higher priority and restarts, the extra-life fanfare (playExtraLife) takes over whatever is playing
// and does not restart, going back to the theme (playMusic) is only a selection.

test('play replaces the cue only for a higher priority, and restarts it from its beginning', () => {
  const { audio } = new GameComponents();

  startCue(audio, SoundCueId.StreetTheme, SoundCueId.StreetTheme);
  audio.play(SoundCueId.Jump);
  assert.equal(audio.playing, SoundCueId.Jump);
  assert.equal(startedCue(audio), SoundCueId.Silence, 'the new cue starts afresh');

  startCue(audio, SoundCueId.HeldStrike, SoundCueId.HeldStrike);
  audio.play(SoundCueId.Jump);
  assert.equal(audio.playing, SoundCueId.HeldStrike, 'a lower priority does not interrupt');
  assert.equal(startedCue(audio), SoundCueId.HeldStrike);

  audio.play(SoundCueId.HeldStrike);
  assert.equal(startedCue(audio), SoundCueId.HeldStrike, 'the same cue is not restarted');
});

test('the extra-life fanfare takes over a higher priority cue and does not restart itself', () => {
  const { audio } = new GameComponents();

  startCue(audio, SoundCueId.HeldStrike, SoundCueId.HeldStrike);
  audio.playExtraLife();
  assert.equal(audio.playing, SoundCueId.ExtraLife);
  assert.equal(
    startedCue(audio),
    SoundCueId.HeldStrike,
    'the fanfare starts because it is not the started cue',
  );

  startCue(audio, SoundCueId.ExtraLife, SoundCueId.ExtraLife);
  audio.playExtraLife();
  assert.equal(
    startedCue(audio),
    SoundCueId.ExtraLife,
    'a second life keeps the cue already started',
  );
});

test('playMusic only selects the theme', () => {
  const { audio } = new GameComponents();

  startCue(audio, SoundCueId.Knockdown, SoundCueId.Knockdown);
  audio.playMusic();
  assert.equal(audio.playing, SoundCueId.StreetTheme);
  assert.equal(startedCue(audio), SoundCueId.Knockdown);
});
