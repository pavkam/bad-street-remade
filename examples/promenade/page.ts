// A page of its own: the shipped game with the promenade (no enemy) in the first street's place.
//
//   node tools/build/build-page.mjs examples/promenade/page.ts dist/promenade-page.js
//
// and open dist/promenade-page.html from `npm start`.
import { type BrowserGame, browserGame } from 'badstr/browser-game.js';
import { nextShippedStreetIndex, SHIPPED_STREETS } from 'badstr/streets/shipped-streets.js';
import { promenadeStreet } from './street.js';

/** Build the page for the example's custom street. */
export function start(): BrowserGame {
  return browserGame({
    // The browser test follows the stage and clock through each new game.
    onStart(game) {
      Object.assign(globalThis, { trialGame: game });
    },
    nextStreetIndex: nextShippedStreetIndex,
    streets: [promenadeStreet(), ...SHIPPED_STREETS.slice(1)],
  });
}
