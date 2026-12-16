// A page of its own: the shipped game with the promenade (no enemy) in the first street's place.
//
//   node tools/build-page.mjs src/examples/promenade/page.ts dist/promenade-page.js
//
// and open dist/promenade-page.html from `npm start`.
import { BrowserGame } from '../../game.js';
import { StreetRegistry } from '../../game/streets/registry.js';
import { ORIGINAL_SCENARIOS } from '../../scenarios/original-streets.js';
import { promenadeScenario } from './street.js';

const FIRST_STREET = 1;
const SECOND_STREET = 2;

export class PromenadeGame extends BrowserGame {
  override readonly streets = new StreetRegistry([
    promenadeScenario(FIRST_STREET, SECOND_STREET),
    ...ORIGINAL_SCENARIOS.filter((scenario) => scenario.definition.id !== FIRST_STREET),
  ]);
}

/** What the page calls: `start().initialize()`. */
export function start(): PromenadeGame {
  const game = PromenadeGame.fromDocument();

  // The browser test reaches the game through this (tests/browser-e2e/page.mjs, readGameState).
  Object.assign(globalThis, { trialGame: game });

  return game;
}
