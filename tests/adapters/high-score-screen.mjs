// The high-score screen on parts alone: the game's loop is the functions of `services`.
import { STEP_MS } from '../../dist/timing.js';
import { highScores } from '../../dist/lobby/high-scores.js';

/**
 * Runs the screen for `score`; answers as the recordings do: whether a key left for the menu, whether the
 * score took a place in the table, and the name entry if there was one. `readNameKey` gives the keys of a
 * name, `pollKey` those of every other wait.
 */
export async function runHighScoreScreen(components, services, score) {
  const last = components.highScores.rows.at(-1).score;
  let tick = 0;
  let typing = false;
  let entry;
  // The game as the screen sees it: its parts, with the loop of `services`.
  const screen = highScores(
    overlay(components, {
      clock: {
        // This recording samples the cursor and input idle time in whole milliseconds.
        readMilliseconds: () => Math.round(tick * STEP_MS),
        waitMilliseconds: services.waitMilliseconds,
      },
      lobby: { checkDemoExit: async () => 'continue' },
      async waitFrame() {
        await services.waitFrame();
        tick++;
      },
      readFire: services.readFire,
      wait: services.wait,
      boundary(name) {
        typing = name === 'high-score.key';
        entry = screen.entry;
      },
      pollKey: () => services.pollKey(),
      // One key of the name for each turn of the entry.
      keyboard: {
        plays: () => false,
        nextPress() {
          const key = typing ? services.readNameKey() : undefined;

          typing = false;

          return key === undefined ? undefined : { key };
        },
      },
    }),
  );
  const step = await screen.show(score);

  return {
    outcome: { returnToMenu: step === 'to-menu', inserted: score > last },
    entry,
    table: screen,
  };
}

/** `base` with `members` in front, getters of the game's own (its `clock`) among those they replace. */
function overlay(base, members) {
  return Object.create(base, Object.getOwnPropertyDescriptors(members));
}
