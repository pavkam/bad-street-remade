import { SHIPPED_STREETS } from './shipped-streets.js';
import { firstStreet } from './street-one.js';
import { longFirstStreet } from './street-one-long.js';
import { secondStreet } from './street-two.js';
import { longSecondStreet } from './street-two-long.js';
import { thirdStreet } from './street-three.js';
import { longThirdStreet } from './street-three-long.js';
import { fourthStreet } from './street-four.js';
import { longFourthStreet } from './street-four-long.js';
import { fifthStreet } from './street-five.js';
import { longFifthStreet } from './street-five-long.js';
import { sixthStreet } from './street-six.js';
import { longSixthStreet } from './street-six-long.js';
import { seventhStreet } from './street-seven.js';
import { longSeventhStreet } from './street-seven-long.js';
import { eighthStreet } from './street-eight.js';
import { longEighthStreet } from './street-eight-long.js';
import { ninthStreet } from './street-nine.js';
import { longNinthStreet } from './street-nine-long.js';
import { tenthStreet } from './street-ten.js';
import { longTenthStreet } from './street-ten-long.js';
import type { Street } from './engine/index.js';

/** Each classic street that has been lengthened, with the long street that takes its place. */
const LENGTHENED = new Map<Street, Street>([
  [firstStreet, longFirstStreet],
  [secondStreet, longSecondStreet],
  [thirdStreet, longThirdStreet],
  [fourthStreet, longFourthStreet],
  [fifthStreet, longFifthStreet],
  [sixthStreet, longSixthStreet],
  [seventhStreet, longSeventhStreet],
  [eighthStreet, longEighthStreet],
  [ninthStreet, longNinthStreet],
  [tenthStreet, longTenthStreet],
]);

/**
 * The streets the page plays: the shipped list, place for place and on the same route, with each
 * street that has been lengthened standing where its classic stood. A street not yet lengthened is
 * the shipped one.
 */
export const LONG_STREETS: readonly Street[] = SHIPPED_STREETS.map(
  (shipped) => LENGTHENED.get(shipped) ?? shipped,
);
