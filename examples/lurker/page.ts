// Build with node tools/build/build-page.mjs examples/lurker/page.ts dist/lurker-page.js
import { type BrowserGame, browserGame } from 'badstr/browser-game.js';
import { nextShippedStreetIndex, SHIPPED_STREETS } from 'badstr/streets/shipped-streets.js';
import { lurkerStreet } from './street.js';

/** Replace the first street. Its units and their pictures travel with it. */
export function start(): BrowserGame {
  return browserGame({
    nextStreetIndex: nextShippedStreetIndex,
    streets: [lurkerStreet, ...SHIPPED_STREETS.slice(1)],
  });
}
