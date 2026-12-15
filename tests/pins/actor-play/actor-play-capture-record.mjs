// Prints the current actor play behaviour. The checked-in fixture was recorded from the build
// before the actor classes were split (modernization a23a9cd); do not re-record it to make a test pass.
import { captureActorPlay } from './actor-play-capture.mjs';

console.log(JSON.stringify(await captureActorPlay(), null, 2));
