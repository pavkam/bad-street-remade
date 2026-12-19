import type { PlayerUnit } from '../player.js';
import { step } from '../../shared/frames.js';
import { sheet } from '../poses.js';
import type { UnitSequence } from '../../unit-script.js';

const { poses } = sheet;

/** One walk cycle; the order is read again before each pose. */
const STRIDE = [
  step(poses.WalkWide, { milliseconds: 167, unitsPerSecond: 54 }),
  step(poses.WalkUpright, { milliseconds: 167 }),
  step(poses.WalkFrontFoot, { milliseconds: 167 }),
  step(poses.WalkBent, { milliseconds: 167 }),
] as const;

/** He walks the way he faces for as long as he is asked to. */
export function* walk(player: PlayerUnit): UnitSequence {
  player.face('forward');
  yield player.presentFrame(step(poses.Ready));

  for (;;) {
    for (const frame of STRIDE) {
      if (!player.commandUnchanged()) {
        yield player.refresh();

        return;
      }

      yield player.presentFrame(frame);
    }
  }
}
