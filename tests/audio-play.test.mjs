import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../dist/game.js';
import { Strength } from '../dist/sounds/game-sound.js';
import { extraLife } from '../dist/sounds/extra-life.js';
import { heldStrike } from '../dist/sounds/held-strike.js';
import { jump } from '../dist/sounds/jump.js';
import { knockdown } from '../dist/sounds/knockdown.js';
import { punch } from '../dist/sounds/punch.js';
import { streetTheme } from '../dist/sounds/street-theme.js';
import { startCue, startedCue } from './adapters/audio-cue.mjs';
import { startCast } from './adapters/play-stage.mjs';

// The ways the game asks for a sound, and how each differs: an actor's sound needs to be stronger than the
// one playing and starts from its beginning, the extra-life fanfare takes over whatever is playing and
// does not start again, going back to the theme is only a selection.

test("an actor's sound replaces only a weaker one, and starts from its beginning", () => {
  const { game } = startCast({ cast: [] });
  const { audio } = game;
  const actor = game.actors.of(game.slots.items[0]);

  startCue(audio, streetTheme, streetTheme);
  actor.sound(jump);
  assert.equal(audio.playing, jump);
  assert.equal(startedCue(audio), undefined, 'the new sound starts afresh');

  startCue(audio, heldStrike, heldStrike);
  actor.sound(jump);
  assert.equal(audio.playing, heldStrike, 'a weaker one does not interrupt');
  assert.equal(startedCue(audio), heldStrike);

  actor.sound(heldStrike);
  assert.equal(startedCue(audio), heldStrike, 'the same sound is not restarted');

  startCue(audio, undefined, undefined);
  assert.equal(punch.strength, Strength.Theme);
  actor.sound(punch);
  assert.equal(audio.playing, undefined, 'one as weak as the theme is not heard even in silence');
});

test('the extra-life fanfare takes over a stronger sound and does not restart itself', () => {
  const { audio, session } = new Game();
  const earnLife = () => {
    session.active.score = 50_000;
    session.active.lives = 2;
    assert.ok(session.award(1));
  };

  startCue(audio, heldStrike, heldStrike);
  earnLife();
  assert.equal(audio.playing, extraLife);
  assert.equal(
    startedCue(audio),
    heldStrike,
    'the fanfare starts because it is not the started sound',
  );

  startCue(audio, extraLife, extraLife);
  earnLife();
  assert.equal(startedCue(audio), extraLife, 'a second life keeps the sound already started');
});

test('playTrack only selects the theme, and stopEffect only when its effect is playing', () => {
  const { audio } = new Game();

  startCue(audio, knockdown, knockdown);
  audio.stopEffect(heldStrike);
  assert.equal(audio.playing, knockdown);
  audio.stopEffect(knockdown);
  assert.equal(audio.playing, streetTheme);
  assert.equal(startedCue(audio), knockdown);

  startCue(audio, knockdown, knockdown);
  audio.playTrack();
  assert.equal(audio.playing, streetTheme);
  assert.equal(startedCue(audio), knockdown);
});
