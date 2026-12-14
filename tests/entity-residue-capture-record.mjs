// Prints the current entity residue behaviour. The checked-in fixture was recorded before the
// entity byte idioms were retyped; do not re-record it to make a test pass.
import { captureEntityResidue } from './entity-residue-capture.mjs';

console.log(JSON.stringify(captureEntityResidue(), null, 2));
