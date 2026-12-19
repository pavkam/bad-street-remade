import type { PlayerUnit } from '../player.js';
import { step } from '../../shared/frames.js';
import { letGo, targetIs } from './attack.js';
import { UnitSignal } from '../../signal.js';
import { hit } from '../../hit.js';
import { Impact } from '../../impact.js';
import { SpawnBehavior } from '../../action.js';
import { UnitKind } from '../../kinds.js';
import { sheet } from '../poses.js';
import type { UnitSequence } from '../../unit-script.js';

const { poses } = sheet;

/** Reaches out and grabs: a miss whiffs, a catch holds and may draw the dog's compliment. */
export function* forwardThrow(player: PlayerUnit): UnitSequence {
  player.broadcast(UnitSignal.ThrowRelease);
  yield player.presentFrame(step(poses.ThrowReach));

  if (!player.strike(forwardThrow.hit)) {
    yield player.presentFrame(step(poses.ThrowExtend, { milliseconds: 167 }));
    yield player.presentFrame(step(poses.ThrowReach, { milliseconds: 167 }));
    yield player.refresh();

    return;
  }

  if (targetIs(player, 'answersHoldWithBubble')) {
    player.launch({
      kind: UnitKind.SpeechBubble,
      behavior: SpawnBehavior.NiceDogBubble,
      xOffset: 24,
      yOffset: -1,
      inheritFacing: false,
    });
  }

  yield player.presentFrame(step(poses.ThrowExtend, { milliseconds: 167 }));

  do {
    yield player.presentFrame(step(poses.ThrowReach, { milliseconds: 167 }));
  } while (player.commandUnchanged());

  letGo(player);
  yield player.refresh();
}

forwardThrow.hit = hit(Impact.Knockback, { height: 26, near: 30, far: 80, contactAhead: 44 });
