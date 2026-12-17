import { GameParameters } from '../../parameters.js';
import { ActorDirection, Facing } from '../facing.js';
import { HoldState } from '../slots.js';
import type { Button } from '../../keyboard/index.js';
import { SoundPriority } from '../sound-priority.js';
import { jump, landing } from '../../sounds/index.js';
import { type ActionIdentity, ActorSignal, sameIdentity } from '../action.js';
import type { ActorFrame, ActorMotion, ActorSequence } from '../actor.js';
import { hop, motionOptions, step } from '../shared/frames.js';
import type { PlayerActor } from './player.js';
import { sheet } from './poses.js';

// The player on the move: standing, crouching, walking and jumping, and whether the buttons of a move are still held.

const { poses } = sheet;

/** The climbs of the three jumps, each as the height gained on every update (27, 42 and 21 in all). */
/* eslint-disable @typescript-eslint/no-magic-numbers -- the original's heights, one per frame */
const LOW_TUCKED_CLIMB = [1, 15, 8, 2, 1];
const HIGH_RAISED_CLIMB = [24, 10, 6, 2];
const LOW_RAISED_CLIMB = [16, 4, 1];
/* eslint-enable @typescript-eslint/no-magic-numbers */

/** The three jumps that the momentum chooses from. */
interface JumpArcs {
  readonly lowTuck: readonly ActorFrame[];
  readonly highRaised: readonly ActorFrame[];
  readonly lowRaised: readonly ActorFrame[];
}

/** A jump up and down again; its first update may set the sideways speed. */
function jumpArc(
  pose: (typeof poses)['JumpTucked'],
  climb: readonly number[],
  launch: ActorMotion,
): readonly ActorFrame[] {
  return hop(climb).map((shift, index) =>
    step(pose, { shift, ...motionOptions(index === 0 ? launch : 'preserve') }),
  );
}

/** A running jump takes off with a speed of its own. */
const RUNNING_JUMPS: JumpArcs = {
  lowTuck: jumpArc(poses.JumpTucked, LOW_TUCKED_CLIMB, { speed: 6 }),
  highRaised: jumpArc(poses.JumpRaised, HIGH_RAISED_CLIMB, { speed: 3 }),
  lowRaised: jumpArc(poses.JumpRaised, LOW_RAISED_CLIMB, { speed: 3 }),
};

/** A standing jump keeps whatever speed the player has. */
const STANDING_JUMPS: JumpArcs = {
  lowTuck: jumpArc(poses.JumpTucked, LOW_TUCKED_CLIMB, 'preserve'),
  highRaised: jumpArc(poses.JumpRaised, HIGH_RAISED_CLIMB, 'preserve'),
  lowRaised: jumpArc(poses.JumpRaised, LOW_RAISED_CLIMB, 'preserve'),
};

export function* runningJump(player: PlayerActor): ActorSequence {
  player.sound(jump, SoundPriority.jump, 'the player jumps');
  yield* flyJump(player, RUNNING_JUMPS);
}

export function* standingJump(player: PlayerActor): ActorSequence {
  player.sound(jump, SoundPriority.jump, 'the player jumps');
  player.broadcast(ActorSignal.Jump);
  yield* flyJump(player, STANDING_JUMPS);
}

/** Flies the jump, sounds the landing just before its pose, then hands back control. */
function* flyJump(player: PlayerActor, jumps: JumpArcs): ActorSequence {
  yield* player.presentFrames(selectJumpArc(player, jumps));

  player.sound(landing, SoundPriority.footfall, 'the player lands');
  yield player.presentFrame(step(poses.WalkUpright, { hold: 2 }));
  yield player.refresh();
}

/** Builds up the jump momentum, up to its cap, then picks the jump from it. */
export function selectJumpArc<Arc>(
  player: PlayerActor,
  jumps: Readonly<Record<keyof JumpArcs, Arc>>,
): Arc {
  const { momentumStep, momentumCap, longJumpMomentum } = GameParameters.jump;

  player.jumpMomentum = Math.min(player.jumpMomentum + momentumStep, momentumCap);

  if (player.jumpMomentum < longJumpMomentum) {
    return jumps.lowTuck;
  }

  return player.jumpMomentum < momentumCap ? jumps.highRaised : jumps.lowRaised;
}

export function* idle(player: PlayerActor): ActorSequence {
  yield player.presentFrame(step(poses.Ready));
  yield player.refresh();
}

export function* heldCrouch(player: PlayerActor): ActorSequence {
  do {
    yield player.presentFrame(step(poses.Crouch, { stop: true }));
  } while (player.commandUnchanged());

  yield player.refresh();
}

/** One walk cycle; the buttons are read again before each pose. */
const STRIDE = [
  step(poses.WalkWide, { hold: 3, speed: 3 }),
  step(poses.WalkUpright, { hold: 3 }),
  step(poses.WalkFrontFoot, { hold: 3 }),
  step(poses.WalkBent, { hold: 3 }),
] as const;

export function* walkWhileHeld(player: PlayerActor): ActorSequence {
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

/** How most attacks end: he stands ready on the ground until the buttons change, then hands back control. */
export function* settle(player: PlayerActor): ActorSequence {
  do {
    player.state.holdState = HoldState.Released;
    yield player.presentFrame(step(poses.Ready, { ground: true, stop: true }));
  } while (player.commandUnchanged());

  yield player.refresh();
}

/**
 * Whether the player's heading and facing disagree, which swaps the left and right controls of a
 * held attack command: a heading to the left disagrees with facing right, a heading to the right
 * with facing left.
 */
export function headingOpposesFacing(direction: number, facing: Facing): boolean {
  return direction === ActorDirection.Left ? facing === Facing.Right : facing === Facing.Left;
}

/** Whether up and down, or left and right, are held together; the player then keeps its last move. */
export function opposing(buttons: ReadonlySet<Button>): boolean {
  return (
    (buttons.has('up') && buttons.has('down')) || (buttons.has('left') && buttons.has('right'))
  );
}

/** The buttons with left for right and right for left. */
export function mirrored(buttons: ReadonlySet<Button>): ReadonlySet<Button> {
  const opposite: Partial<Record<Button, Button>> = { left: 'right', right: 'left' };

  return new Set([...buttons].map((button) => opposite[button] ?? button));
}

/** Whether the buttons still ask for the move being played, whichever way the player has turned in it. */
export function attackStillHeld(player: PlayerActor): boolean {
  let expected: ActionIdentity | undefined = player.control.lastSelection?.identity;
  const current = player.readSelection().identity;

  if (
    expected?.kind === 'input' &&
    expected.buttons.has('attack') &&
    headingOpposesFacing(player.state.direction, player.state.facing)
  ) {
    expected = { kind: 'input', buttons: mirrored(expected.buttons) };
  }

  return sameIdentity(current, expected);
}
