// A page of its own: the shipped game with the promenade (no enemy) in the first street's place.
//
//   node tools/build/build-page.mjs examples/promenade/page.ts dist/promenade-page.js
//
// and open dist/promenade-page.html from `npm start`.
import { BrowserGame } from 'badstr/page/browser-game.js';
import { SHIPPED_STREETS } from 'badstr/streets/shipped-streets.js';
import { promenadeStreet } from './street.js';

const FIRST_STREET = 1;
const SECOND_STREET = 2;

export class PromenadeGame extends BrowserGame {
  override readonly streets = [
    promenadeStreet(FIRST_STREET, SECOND_STREET),
    ...SHIPPED_STREETS.filter((street) => street.id !== FIRST_STREET),
  ];
}

/** What the page calls: `start().initialize()`. */
export function start(): PromenadeGame {
  const game = PromenadeGame.fromDocument();

  // The browser test reaches the game through this (tests/browser-e2e/page.mjs, readGameState).
  Object.assign(globalThis, { trialGame: game });

  return game;
}
