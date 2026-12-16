// A page of its own: the shipped game with one more street (the Lurker's, first in the order) and
// one more family. Bundle it with
//
//   node tools/build-page.mjs examples/lurker/page.ts dist/lurker-page.js lurker=examples/lurker/pictures sounds:lurker=examples/lurker/sounds
//
// and open dist/lurker-page.html from `npm start`. The game is the one `npm run build` makes except for what this
// file passes to it: `streets` and `families` are the members of `GameEnvironment` a game fills in.
import pictures from 'badstr:pictures:lurker';
import sounds from 'badstr:sounds:lurker';
import { BrowserGame } from 'badstr/game.js';
import { FAMILIES } from 'badstr/game/actors/families.js';
import { StreetRegistry } from 'badstr/game/streets/registry.js';
import { ORIGINAL_SCENARIOS } from 'badstr/scenarios/original-streets.js';
import { pictureRecord } from 'badstr/resources.js';
import { makeLurker } from './lurker.js';
import { lurkerStreetScenario } from './street.js';

const lurkers = makeLurker(pictureRecord(pictures), sounds);
/** The Lurker's street takes the place of the first street and hands on to the second. */
const FIRST_STREET = 1;
const SECOND_STREET = 2;

export class LurkerGame extends BrowserGame {
  override readonly families = [...FAMILIES, lurkers];
  override readonly streets = new StreetRegistry([
    lurkerStreetScenario(lurkers, FIRST_STREET, SECOND_STREET),
    ...ORIGINAL_SCENARIOS.filter((scenario) => scenario.definition.id !== FIRST_STREET),
  ]);
}

/** What the page calls: `start().initialize()`. */
export function start(): LurkerGame {
  return LurkerGame.fromDocument();
}
