// The high-score screen on parts alone: the game's loop is the functions of `services`.
import { HighScoreScreen } from '../../dist/game/lobby/high-scores.js';

/**
 * Runs the screen for `score`; answers as the recordings do: whether a key left for the menu, whether the
 * score took a place in the table, and the name entry if there was one. `readNameKey` gives the keys of a
 * name, `pollKey` every other poll.
 */
export async function runHighScoreScreen(components, services, score) {
  const last = components.highScores.rows.at(-1).score;
  let typing = false;
  let entry;
  const screen = new HighScoreScreen({
    components,
    environment: { yieldInput: services.yieldInput },
    demo: { checkExit: async () => 'continue' },
    renderFrame: services.renderFrame,
    readFire: services.readFire,
    waitWithSceneUpdates: services.waitWithSceneUpdates,
    boundary(name) {
      typing = name === 'high-score.key';
      entry = screen.nameEntry;
    },
    pollKey() {
      const key = typing ? services.readNameKey() : services.pollKey();

      typing = false;

      return key;
    },
  });
  const step = await screen.run(score);

  return { outcome: { returnToMenu: step === 'to-menu', inserted: score > last }, entry };
}
