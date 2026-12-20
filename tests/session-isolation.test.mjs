import assert from 'node:assert/strict';
import test from 'node:test';
import { createHash } from 'node:crypto';
import { runSession } from './adapters/street-game-fixture.mjs';

// Compare concurrent games with independent runs of the current code. Each
// game has its own controls, score table, clock, random choices and renderer.
async function play(street, enterScore) {
  const keys = [...Array(street - 1).fill('1'), '3'];
  const initials = ['A', 'B', 'C', 'Enter'];
  const pictures = createHash('sha256');
  let playing = false;
  let turns = 0;
  let result;

  await runSession(
    (name, game) => {
      const { session, keyboard } = game;

      if (name === 'menu.ready') {
        const key = keys.shift();

        keyboard.press(`Digit${key}`, key);
      }

      if (name === 'stage.enter') {
        assert.equal(session.active.streetIndex, street - 1);
        playing = true;

        if (enterScore) {
          session.active.score = 20000;
          session.active.lives = 1;
          game.playfield.units.player.health = 0;
        } else {
          keyboard.press('ArrowRight');
        }
      }

      if (name === 'high-score.key') {
        const key = initials.shift();
        const code = key === 'Enter' ? key : `Key${key}`;

        keyboard.press(code, key);
        keyboard.release(code);
      }

      if (name === 'stage.frame.after') {
        turns++;
      }

      if (playing && (enterScore ? name === 'menu.enter' : turns === 50)) {
        result = {
          leader: game.highScores.leader,
          turns,
          milliseconds: game.clock.readMilliseconds(),
        };

        return true;
      }
    },
    { onPicture: ({ pixels }) => pictures.update(pixels) },
  );

  assert.equal(result.leader.name, enterScore ? 'ABC' : 'AMB');

  return { ...result, pictures: pictures.digest('hex') };
}

test('interleaved sessions match their solo runs without sharing pictures or scores', async () => {
  const runs = [() => play(1, false), () => play(3, false), () => play(1, true)];
  const solo = [];

  for (const run of runs) {
    solo.push(await run());
  }

  assert.equal(new Set(solo.map((run) => run.pictures)).size, runs.length);
  assert.deepEqual(await Promise.all(runs.map((run) => run())), solo);
});
