import assert from 'node:assert/strict';
import test from 'node:test';
import { game as createGame } from '../dist/game/game.js';
import { SoundPriority } from '../dist/units/sound-priority.js';
import { extraLife, streetTheme } from '../dist/sounds/index.js';
import { heldStrike, jump, knockback, knockdown, punch } from './audio-cues/retired-cues/index.mjs';
import { startCue, startedCue } from './adapters/audio-cue.mjs';
import { startCast } from './adapters/play-stage.mjs';

// The ways the game asks for a sound, and how each differs: an actor's sound needs a higher priority than the
// one playing and starts from its beginning, the extra-life fanfare takes over whatever is playing but
// itself, going back to the theme is only a selection. Where this departs from the original:
// sound-departures.test.mjs.

test("an actor's sound replaces only one of a lower priority, and starts from its beginning", () => {
  const { game } = startCast({ cast: [] });
  const { audio } = game;
  const actor = game.playfield.units.unitOf(game.playfield.units.player);

  startCue(audio, streetTheme, streetTheme);
  actor.sound(jump, SoundPriority.jump, 'a test');
  assert.equal(audio.playing, jump);
  assert.equal(audio.reason, 'a test');
  assert.equal(startedCue(audio), undefined, 'the new sound starts afresh');

  startCue(audio, heldStrike, heldStrike);
  actor.sound(jump, SoundPriority.jump, 'a test');
  assert.equal(audio.playing, heldStrike, 'a weaker one does not interrupt');
  assert.equal(startedCue(audio), heldStrike);

  actor.sound(heldStrike, SoundPriority.heldStrike, 'a test');
  assert.equal(startedCue(audio), heldStrike, 'the same sound is not restarted');

  startCue(audio, punch, punch);
  actor.sound(knockback, SoundPriority.blow, 'a test');
  assert.equal(audio.playing, punch, 'an equal one does not interrupt');
});

test('the extra-life fanfare takes over one of a higher priority and does not restart itself', () => {
  const { audio, session } = createGame();
  const earnLife = () => {
    session.active.score = 50_000;
    session.active.lives = 2;
    assert.ok(session.award(1));
  };

  startCue(audio, heldStrike, heldStrike);
  earnLife();
  assert.equal(audio.playing, extraLife);
  assert.equal(startedCue(audio), undefined, 'the fanfare starts from its beginning');

  startCue(audio, extraLife, extraLife);
  earnLife();
  assert.equal(startedCue(audio), extraLife, 'a second life keeps the sound already started');
});

test('playMusic only selects the theme, and stop only when its effect is playing', () => {
  const { audio } = createGame();

  startCue(audio, knockdown, knockdown);
  audio.stop(heldStrike);
  assert.equal(audio.playing, knockdown);
  audio.stop(knockdown);
  assert.equal(audio.playing, streetTheme);
  assert.equal(startedCue(audio), knockdown);

  startCue(audio, knockdown, knockdown);
  audio.playMusic();
  assert.equal(audio.playing, streetTheme);
  assert.equal(startedCue(audio), knockdown);
});
