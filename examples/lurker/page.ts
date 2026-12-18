// A page of its own: the shipped game with one more street (the Lurker's, first in the order) and
// one more family. Bundle it with
//
//   node tools/build/build-page.mjs examples/lurker/page.ts dist/lurker-page.js lurker=examples/lurker/pictures//
// and open dist/lurker-page.html from `npm start`. The game is the one `npm run build` makes except for what this
// file passes to it through the `streets` and `families` game options.
import pictures from 'badstr:pictures:lurker';
import { type BrowserGame, browserGame } from 'badstr/browser-game.js';
import { FAMILIES } from 'badstr/units/families.js';
import { nextShippedStreetIndex, SHIPPED_STREETS } from 'badstr/streets/shipped-streets.js';
import { lurker } from './lurker.js';
import { lurkerStreet } from './street.js';

const lurkers = lurker.family(pictures);

/** Build the page for the example's custom street. */
export function start(): BrowserGame {
  return browserGame({
    families: [...FAMILIES, lurkers],
    nextStreetIndex: nextShippedStreetIndex,
    streets: [lurkerStreet(lurker), ...SHIPPED_STREETS.slice(1)],
  });
}
