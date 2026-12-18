// A page of its own: the shipped game with the promenade (no enemy) in the first street's place.
//
//   node tools/build/build-page.mjs examples/promenade/page.ts dist/promenade-page.js
//
// and open dist/promenade-page.html from `npm start`.
import { browserGame } from 'badstr/page/browser-game.js';
import type { BrowserGame } from 'badstr/page/index.js';
import { SHIPPED_STREETS } from 'badstr/streets/shipped-streets.js';
import { promenadeStreet } from './street.js';

const FIRST_STREET = 1;
const SECOND_STREET = 2;

/** Build the page for the example's custom street. */
export function start(): BrowserGame {
  return browserGame({
    // The browser test follows the stage and clock through each new game.
    onStart(game) {
      Object.assign(globalThis, { trialGame: game });
    },
    streets: [
      promenadeStreet(FIRST_STREET, SECOND_STREET),
      ...SHIPPED_STREETS.filter((street) => street.id !== FIRST_STREET),
    ],
  });
}
