import { Action } from './action.js';
import type { UnitSequence } from '../../unit-script.js';

/** He lands and takes the next order: what an order that makes no sense comes to. */
export class Land extends Action {
  override *perform(): UnitSequence {
    yield* this.player.restoreAssetAndRefresh();
  }
}
