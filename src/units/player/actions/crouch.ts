import type { ActorSequence } from '../../actor.js';
import { sheet } from '../poses.js';
import { Action } from './action.js';

const { poses } = sheet;

/** He crouches for as long as he is asked to. */
export class Crouch extends Action {
  override *perform(): ActorSequence {
    do {
      yield this.show(poses.Crouch, { stop: true });
    } while (this.player.commandUnchanged());

    yield this.player.refresh();
  }
}
