import { sheet } from '../poses.js';
import { Action } from './action.js';
import type { UnitSequence } from '../../unit-script.js';

const { poses } = sheet;

/** He stands ready and looks at once for what to do next. */
export class Idle extends Action {
  override *perform(): UnitSequence {
    yield this.show(poses.Ready);
    yield this.player.refresh();
  }
}
