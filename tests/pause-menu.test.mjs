import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { game as createGame } from '../dist/game/game.js';
import { testHost } from '../dist/testing/test-host.js';
import { STAND_IN_DISPLAY } from './adapters/stand-in-artwork.mjs';
import { screenLines, watchCards } from './adapters/recording-surface.mjs';

function tap(game, code) {
  game.keyboard.press(code);
  game.keyboard.release(code);
}

function picture(image) {
  return createHash('sha256').update(image.rgbaBytes()).digest('hex');
}

// Capture every displayed frame from the stage card through the first seconds of play.
// Repeat with a pause long enough to exhaust the title menu's idle timer at each boundary.
async function opening(pauseAt, ask = (game) => tap(game, 'Escape')) {
  const frames = [];
  let phase;
  let holding;
  let resumed = false;
  let waits = 0;
  let turns = 0;
  const host = testHost({
    onPicture(image) {
      if (holding && image === holding.screen) {
        assert.equal(picture(image), holding.picture);
        assert.equal(waits, 200);
        assert.equal(game.keyboard.heldButtons().size, 0);
        holding = undefined;
        resumed = true;
      }
    },
    onBoundary(name, current) {
      if (name === 'menu.ready') {
        assert.equal(phase, undefined);
        // Leaving a menu alone asks for nothing. No stage may open paused because of it.
        current.pauseSoon();
        tap(current, 'Enter');
      } else if (name === 'stage.setup') {
        phase = 'card';
      } else if (name === 'stage.enter') {
        phase = 'play';
      } else if (name === 'stage.frame.after') {
        // A key pressed at frame.after precedes this same turn's stage.frame.after.
        assert.ok(!holding || waits === 0);

        if (++turns === 40) {
          current.stop();
        }
      }

      if (!phase || name !== 'frame.after') {
        return;
      }

      if (holding) {
        assert.equal(current.session, holding.session);
        assert.equal(current.session.secondsRemaining, holding.seconds);
        assert.equal(current.playfield, holding.field);
        assert.equal(current.playfield.camera.worldColumn, holding.camera);
        assert.ok(screenLines(current).some(({ text }) => text === 'PAUSED'));
        assert.ok(++waits <= 200);

        if (waits === 200) {
          // Holding Enter to resume must not throw a punch.
          current.keyboard.press('Enter');
        }

        return;
      }

      if (phase === 'card' && current.playfield.entry) {
        phase = 'scroll';
      }

      const pixels = picture(current.screen);

      frames.push([phase, current.session.secondsRemaining, pixels]);

      if (phase === pauseAt && !resumed) {
        holding = {
          screen: current.screen,
          picture: pixels,
          session: current.session,
          seconds: current.session.secondsRemaining,
          field: current.playfield,
          camera: current.playfield.camera.worldColumn,
        };
        ask(current);
      }
    },
  });
  const game = watchCards(createGame({ ...STAND_IN_DISPLAY, ...host }));

  await game.run();
  assert.equal(resumed, pauseAt !== undefined);

  return frames;
}

test('Escape holds the stage card, opening scroll and fight without advancing the clock or changing any frame', async () => {
  const uninterrupted = await opening();

  for (const phase of ['card', 'scroll', 'play']) {
    assert.deepEqual(await opening(phase), uninterrupted, phase);
  }
});

test('a player who leaves the page finds the stage as it was, and is asked to resume once', async () => {
  const uninterrupted = await opening();
  // The browser can report one departure twice: the window's focus, then the hidden tab.
  const leave = (game) => {
    game.pauseSoon();
    game.pauseSoon();
  };

  for (const phase of ['card', 'scroll', 'play']) {
    assert.deepEqual(await opening(phase, leave), uninterrupted, phase);
  }
});

test('the pause menu changes audio, opens help and scores, and requires confirmation to leave', async () => {
  const keys = [
    ['RESUME', 'ArrowDown'],
    ['ALL SOUND', 'Enter'],
    ['MUTED', 'Enter'],
    ['ON', 'ArrowDown'],
    ['MUSIC', 'ArrowLeft'],
    ['OFF', 'ArrowDown'],
    ['CONTROLS', 'Enter'],
    ['ATTACK', 'Escape'],
    ['CONTROLS', 'ArrowDown'],
    ['HIGH SCORES', 'Enter'],
    ['ESC  BACK', 'Enter'],
    ['HIGH SCORES', 'ArrowDown'],
    ['MAIN MENU', 'Enter'],
    ['CANCEL', 'Escape'],
    ['MAIN MENU', 'Enter'],
    ['CANCEL', 'ArrowDown'],
    ['END GAME', 'Enter'],
  ];
  let entered = false;
  const host = testHost({
    onBoundary(name, game) {
      if (name === 'menu.ready') {
        if (entered) {
          assert.equal(keys.length, 0);
          assert.equal(game.audio.musicEnabled, false);
          assert.equal(game.audio.soundEnabled, true);
          assert.ok(screenLines(game).some(({ text }) => text === 'OFF'));
          game.stop();
        } else {
          tap(game, 'Enter');
        }
      } else if (name === 'stage.frame.after') {
        assert.equal(entered, false);
        entered = true;
        tap(game, 'Escape');
      } else if (entered && name === 'frame.after') {
        const [expected, key] = keys.shift();
        const lines = screenLines(game);

        assert.ok(
          lines.some(({ text }) => text === expected),
          expected,
        );
        tap(game, key);
      }
    },
  });
  const game = watchCards(createGame({ ...STAND_IN_DISPLAY, ...host }));

  await game.run();
  assert.equal(keys.length, 0);
});

test('a stopped game leaves the pause screen without a final render or a new turn', async () => {
  let stopping;
  const host = testHost({
    onBoundary(name, game) {
      if (name === 'menu.ready') {
        tap(game, 'Enter');
      }

      if (name === 'stage.frame.after') {
        tap(game, 'Escape');
      }

      if (name === 'frame.after' && screenLines(game).some(({ text }) => text === 'PAUSED')) {
        stopping = host.renderer.presented;
        game.stop();
      }
    },
  });
  const game = watchCards(createGame({ ...STAND_IN_DISPLAY, ...host }));

  await game.run();
  assert.equal(host.renderer.presented, stopping);
  assert.equal(host.speaker.requests.at(-1).kind, 'silence');
});
