import { StreetRegistry } from '../game/levels/registry.js';
import { STREET_CHECKPOINTS, type StreetScenario } from '../game/levels/definition.js';
import { firstStreet, playFirstStreet } from './level-one.js';
import { playSecondStreet, secondStreet } from './level-two.js';
import { playThirdStreet, thirdStreet } from './level-three.js';
import { fourthStreet, playFourthStreet } from './level-four.js';
import { fifthStreet, playFifthStreet } from './level-five.js';
import { playSixthStreet, sixthStreet } from './level-six.js';
import { playSeventhStreet, seventhStreet } from './level-seven.js';
import { eighthStreet, playEighthStreet } from './level-eight.js';
import { ninthStreet, playNinthStreet } from './level-nine.js';
import { playTenthStreet, tenthStreet } from './level-ten.js';

const ALL_ENTRIES = STREET_CHECKPOINTS;
/** Streets 1, 2, 6 and 7 end at their second encounter; the original has no third restart point. */
const TWO_ENTRIES = ['opening', 'second-encounter'] as const;

/**
 * Every playable street by original variant. IDs identify original content variants; the
 * displayed stage number advances independently, following each definition's `nextId`.
 */
export const ORIGINAL_SCENARIOS: readonly StreetScenario[] = [
  { definition: firstStreet, entries: TWO_ENTRIES, play: playFirstStreet },
  { definition: secondStreet, entries: TWO_ENTRIES, play: playSecondStreet },
  { definition: thirdStreet, entries: ALL_ENTRIES, play: playThirdStreet },
  { definition: fourthStreet, entries: ALL_ENTRIES, play: playFourthStreet },
  { definition: fifthStreet, entries: ALL_ENTRIES, play: playFifthStreet },
  { definition: sixthStreet, entries: TWO_ENTRIES, play: playSixthStreet },
  { definition: seventhStreet, entries: TWO_ENTRIES, play: playSeventhStreet },
  { definition: eighthStreet, entries: ALL_ENTRIES, play: playEighthStreet },
  { definition: ninthStreet, entries: ALL_ENTRIES, play: playNinthStreet },
  { definition: tenthStreet, entries: ALL_ENTRIES, play: playTenthStreet },
];

export const STREET_DEFINITIONS = ORIGINAL_SCENARIOS.map((scenario) => scenario.definition);

/** The ten streets of the original game. */
export const ORIGINAL_STREETS = new StreetRegistry(ORIGINAL_SCENARIOS);
