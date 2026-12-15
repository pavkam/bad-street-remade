// Prints the current behaviour. The checked-in fixture was recorded from the unmodified code before
// the operands were named; do not re-record it to make a test pass.
import { captureUiResidue } from './ui-residue-capture.mjs';

console.log(JSON.stringify(await captureUiResidue(), null, 2));
