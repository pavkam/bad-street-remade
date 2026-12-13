// Prints the current allocation behaviour. The checked-in fixture was recorded from the code
// before the allocation rules were restated by name; do not re-record it to make a test pass.
import { captureAssetAllocation } from './asset-allocation-capture.mjs';

console.log(JSON.stringify(captureAssetAllocation(), null, 2));
