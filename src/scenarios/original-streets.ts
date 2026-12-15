import { StreetRegistry } from '../game/streets/registry.js';
import type { StreetScenario } from '../game/streets/definition.js';
import { firstStreet, playFirstStreet } from './street-one.js';
import { playSecondStreet, secondStreet } from './street-two.js';
import { playThirdStreet, thirdStreet } from './street-three.js';
import { fourthStreet, playFourthStreet } from './street-four.js';
import { fifthStreet, playFifthStreet } from './street-five.js';
import { playSixthStreet, sixthStreet } from './street-six.js';
import { playSeventhStreet, seventhStreet } from './street-seven.js';
import { eighthStreet, playEighthStreet } from './street-eight.js';
import { ninthStreet, playNinthStreet } from './street-nine.js';
import { playTenthStreet, tenthStreet } from './street-ten.js';

/**
 * Every playable street by original variant. IDs identify original content variants; the
 * displayed stage number advances independently, following each definition's `nextId`.
 */
export const ORIGINAL_SCENARIOS: readonly StreetScenario[] = [
  { definition: firstStreet, play: playFirstStreet },
  { definition: secondStreet, play: playSecondStreet },
  { definition: thirdStreet, play: playThirdStreet },
  { definition: fourthStreet, play: playFourthStreet },
  { definition: fifthStreet, play: playFifthStreet },
  { definition: sixthStreet, play: playSixthStreet },
  { definition: seventhStreet, play: playSeventhStreet },
  { definition: eighthStreet, play: playEighthStreet },
  { definition: ninthStreet, play: playNinthStreet },
  { definition: tenthStreet, play: playTenthStreet },
];

export const STREET_DEFINITIONS = ORIGINAL_SCENARIOS.map((scenario) => scenario.definition);

/** The ten streets of the original game. */
export const ORIGINAL_STREETS = new StreetRegistry(ORIGINAL_SCENARIOS);
