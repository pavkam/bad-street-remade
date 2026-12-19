import type { PlayerUnit } from '../player.js';
import { step } from '../../shared/frames.js';
import { HoldState } from '../../hold.js';
import { sheet } from '../poses.js';
import { ok } from '../../../utils.js';
import { sameIdentity } from '../../action.js';
import { Facing, UnitDirection } from '../../facing.js';
import type { UnitSequence } from '../../unit-script.js';

const { poses } = sheet;

/** What the player can find out about the fighter he has hold of. */
type TargetTrait = 'tooHeavyToLift' | 'answersHoldWithBubble';

/** How most attacks end: he stands ready on the ground until the order changes, then hands back control. */
export function* settle(player: PlayerUnit): UnitSequence {
  do {
    letGo(player);
    yield player.presentFrame(step(poses.Ready, { ground: true, stop: true }));
  } while (player.commandUnchanged());

  yield player.refresh();
}

/** Whoever he holds is free. */
export function letGo(player: PlayerUnit): void {
  player.state.holdState = HoldState.Released;
}

/** Whether he is still asked for the attack he is playing, whichever way he has turned in it. */
export function stillAsked(player: PlayerUnit): boolean {
  const { control, state } = player;
  const asked = control.lastSelection?.identity;
  const now = player.readSelection().identity;

  return sameIdentity(
    now,
    asked?.kind === 'order' && headingOpposesFacing(state.direction, state.facing)
      ? { ...asked, name: asked.turned }
      : asked,
  );
}

/** Whether the fighter he attacks is of such a kind; one whose place has been freed in the meantime is not. */
export function targetIs(player: PlayerUnit, trait: TargetTrait): boolean {
  const { game, state } = player;

  if (state.target === undefined) {
    throw new RangeError('The player has no target');
  }

  if (state.target.role === undefined) {
    return false;
  }

  const target = game.play.unitOf(state.target);

  ok(target, 'A live target must belong to this street');

  return target.definition.attributes[trait];
}

/**
 * Whether the player's heading and facing disagree, which swaps the left and right of an attack he goes
 * on with: a heading to the left disagrees with facing right, a heading to the right with facing left.
 */
export function headingOpposesFacing(direction: number, facing: Facing): boolean {
  return direction === UnitDirection.Left ? facing === Facing.Right : facing === Facing.Left;
}

/** How far most attacks lunge at the target, in world units. */
export const LUNGE_SHIFT = 4;
/** How far he leans back from a target that he has hold of. */
export const RECOIL_SHIFT = 20;
