import type { PlayerUnit } from '../player.js';
import { step } from '../../shared/frames.js';
import { letGo, LUNGE_SHIFT, RECOIL_SHIFT, settle, stillAsked, targetIs } from './attack.js';
import { heldStrike, heldStrikeFinale } from '../../../sounds/index.js';
import { SoundPriority } from '../../sound-priority.js';
import { hit } from '../../hit.js';
import { Impact } from '../../impact.js';
import { Interruption } from '../../state.js';
import { sheet } from '../poses.js';
import { collapseUnderWeight } from './weight.js';
import type { UnitSequence } from '../../unit-script.js';

const { poses } = sheet;

/** How far he steps under the target to lift it, forward to throw it, and back afterwards. */
const LIFT_SHIFT = 10;
const THROW_SHIFT = 20;
const AFTER_THROW_SHIFT = -14;

/** Grabs the target, lifts it overhead and throws it; under one too heavy to lift he collapses. */
export function* heldLinkedStrike(player: PlayerUnit): UnitSequence {
  player.setInterruption(Interruption.ByNothing);
  player.nudge(LUNGE_SHIFT);
  yield player.presentFrame(step(poses.StrikeExtended, { stop: true }));

  if (player.strike(heldLinkedStrike.hit)) {
    yield player.presentFrame(step(poses.StrikeExtended, { milliseconds: 111 }));
    player.nudge(-RECOIL_SHIFT);
    yield player.presentFrame(step(poses.StrikeRecoil, { milliseconds: 111 }));
    player.sound(heldStrike, SoundPriority.heldStrike, 'the player takes hold');
    player.nudge(LIFT_SHIFT);
    player.setInterruption(Interruption.ByAnything);

    if (targetIs(player, 'tooHeavyToLift')) {
      yield* collapseUnderWeight(player);

      return;
    }

    yield* holdAndThrow(player);
  }

  yield* settle(player);
}

/** The target is heaved up and held for as long as the order stands, then thrown. */
function* holdAndThrow(player: PlayerUnit): UnitSequence {
  yield player.presentFrame(step(poses.GrabOverhead, { milliseconds: 167 }));
  yield player.presentFrame(step(poses.LiftOverhead, { milliseconds: 167 }));

  for (;;) {
    player.sound(heldStrike, SoundPriority.heldStrike, 'the player holds someone up');
    yield player.presentFrame(step(poses.GrabOverhead, { milliseconds: 111 }));

    if (!stillAsked(player)) {
      break;
    }

    yield player.presentFrame(step(poses.LiftOverhead, { milliseconds: 111 }));

    if (!stillAsked(player)) {
      break;
    }
  }

  player.sound(heldStrikeFinale, SoundPriority.finish, 'the player throws whom he held');
  letGo(player);
  player.nudge(THROW_SHIFT);
  yield player.presentFrame(step(poses.StrikeExtended, { milliseconds: 111 }));
  player.nudge(AFTER_THROW_SHIFT);
}

heldLinkedStrike.hit = hit(Impact.Transform, { height: 62, near: 50, far: 90, contactAhead: 50 });
