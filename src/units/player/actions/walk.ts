import { step } from '../../shared/frames.js';
import { sheet } from '../poses.js';
import { Action } from './action.js';
import type { UnitSequence } from '../../unit-script.js';

const { poses } = sheet;

/** One walk cycle; the order is read again before each pose. */
const STRIDE = [
  step(poses.WalkWide, { milliseconds: 167, speed: 3 }),
  step(poses.WalkUpright, { milliseconds: 167 }),
  step(poses.WalkFrontFoot, { milliseconds: 167 }),
  step(poses.WalkBent, { milliseconds: 167 }),
] as const;

/** He walks the way he faces for as long as he is asked to. */
export class Walk extends Action {
  override *perform(): UnitSequence {
    this.player.face('forward');
    yield this.show(poses.Ready);

    for (;;) {
      for (const frame of STRIDE) {
        if (!this.player.commandUnchanged()) {
          yield this.player.refresh();

          return;
        }

        yield this.player.presentFrame(frame);
      }
    }
  }
}
