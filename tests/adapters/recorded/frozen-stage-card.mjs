import { GameParameters } from '../../../dist/game/parameters.js';

/**
 * How long the recordings hold the "STAGE n" card: 90 updates, 30 frames. The original holds it 75
 * updates, 25 frames (`0000:0c8a`, `MOV AL,0x4b`), and the game does too. Of a recorded interval only the
 * pictures, the state and the random draws come from the original; its clock ticks, timed presentations
 * and timed speaker requests were recorded from the tag's own TypeScript controller (the frozen native
 * controller, baseline f1023d8, tools/reference/observations/README.md), which waits 90.
 */
export const FROZEN_STAGE_CARD_UPDATES = 90;

/**
 * Makes a game wait the frozen controller's card, so that what the recordings carry in ticks still
 * holds. Only the card's own wait changes; every other wait is the game's.
 */
export function withFrozenStageCard(game) {
  const wait = game.waitWithSceneUpdates.bind(game);

  game.waitWithSceneUpdates = (delay) =>
    wait(delay === GameParameters.stage.startMessageUpdates ? FROZEN_STAGE_CARD_UPDATES : delay);

  return game;
}
