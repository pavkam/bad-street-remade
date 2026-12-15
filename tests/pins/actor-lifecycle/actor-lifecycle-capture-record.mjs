// Prints the current actor lifecycle trace. The checked-in fixture was recorded from the actor classes
// as they were before the single actor class (de5dd57); do not re-record it to make a test pass.
import { captureActorLifecycle } from './actor-lifecycle-capture.mjs';

console.log(JSON.stringify(captureActorLifecycle(), null, 2));
