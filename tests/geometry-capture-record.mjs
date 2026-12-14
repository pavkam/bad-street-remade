// Prints the current geometry behaviour. The checked-in fixture was recorded from the code before
// geometry was restated in game units; do not re-record it to make a test pass.
import { captureGeometry } from './geometry-capture.mjs';

console.log(JSON.stringify(captureGeometry(), null, 2));
