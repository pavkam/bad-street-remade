// Prints the current play of the thrown objects. The checked-in fixture was recorded from the thrown
// objects as they were before they were split into one class each (948b6ea); do not re-record it to make a
// test pass.
import { captureProps } from './props-play-capture.mjs';

console.log(JSON.stringify({ recordedOn: process.argv[2], scenarios: captureProps() }, null, 1));
