import type { ActorSequence } from '../../actor.js';
import { Action } from './action.js';

/** He lands and takes the next order: what an order that makes no sense comes to. */
export class Land extends Action {
  override *perform(): ActorSequence {
    yield* this.player.restoreAssetAndRefresh();
  }
}
