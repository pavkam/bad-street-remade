// A page of its own: the shipped game with the promenade (no enemy) in the first street's place.
//
//   node tools/build-page.mjs src/examples/promenade/page.ts dist/promenade-page.js
//
// and open dist/promenade-page.html from `npm start`.
import { BrowserGame } from '../../game.js';
import type { BadstrGame } from '../../game/controller.js';
import { StreetRegistry } from '../../game/streets/registry.js';
import { ORIGINAL_SCENARIOS } from '../../scenarios/original-streets.js';
import { promenadeScenario } from './street.js';

const FIRST_STREET = 1;
const SECOND_STREET = 2;

export class PromenadeGame extends BrowserGame {
  /** The seconds on the stage clock: the street's limit less what has passed. */
  secondsRemaining(): number | undefined {
    const game = Reflect.get(this, 'game') as BadstrGame | undefined;

    return game?.components.session.clock.secondsRemaining;
  }

  /** The stage number on the panel (1 in the first street, one more for each street played), for the browser test. */
  stageNumber(): number | undefined {
    // BrowserGame keeps its game private; a trial that reads the stage number has to reach for it.
    const game = Reflect.get(this, 'game') as BadstrGame | undefined;

    return game?.components.session.active.stageNumber;
  }

  override readonly streets = new StreetRegistry([
    promenadeScenario(FIRST_STREET, SECOND_STREET),
    ...ORIGINAL_SCENARIOS.filter((scenario) => scenario.definition.id !== FIRST_STREET),
  ]);
}

/** What the page calls: `start().initialize()`. */
export function start(): PromenadeGame {
  const game = PromenadeGame.fromDocument();

  Object.assign(globalThis, { promenade: game });

  return game;
}
