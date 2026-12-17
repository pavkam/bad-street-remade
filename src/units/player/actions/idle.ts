import type { ActorSequence } from '../../actor.js';
import { sheet } from '../poses.js';
import { Action } from './action.js';

const { poses } = sheet;

/** He stands ready and looks at once for what to do next. */
export class Idle extends Action {
  override *perform(): ActorSequence {
    yield this.show(poses.Ready);
    yield this.player.refresh();
  }
}
