import { jump, landing } from '../../../sounds/index.js';
import { SoundPriority } from '../../sound-priority.js';
import { sheet } from '../poses.js';
import { hop, step, type UnitFrame } from '../../shared/frames.js';
import type { PlayerUnit } from '../player.js';
import { UnitSignal } from '../../signal.js';
import type { UnitSequence } from '../../unit-script.js';

const { poses } = sheet;

/** The climbs of the three jumps, each as the height gained on every update (27, 42 and 21 in all). */
/* eslint-disable @typescript-eslint/no-magic-numbers -- heights, one per frame */
const LOW_TUCKED_CLIMB = [1, 15, 8, 2, 1];
const HIGH_RAISED_CLIMB = [24, 10, 6, 2];
const LOW_RAISED_CLIMB = [16, 4, 1];
/* eslint-enable @typescript-eslint/no-magic-numbers */

/** The three jumps that the momentum chooses from. */
export interface JumpArcs {
  readonly lowTuck: readonly UnitFrame[];
  readonly highRaised: readonly UnitFrame[];
  readonly lowRaised: readonly UnitFrame[];
}

/** A jump up and down again; its first update may set the sideways speed. */
function jumpArc(
  pose: (typeof poses)['JumpTucked'],
  climb: readonly number[],
  unitsPerSecond?: number,
): readonly UnitFrame[] {
  return hop(climb).map((shift, index) =>
    step(pose, { shift, ...(index === 0 && unitsPerSecond !== undefined && { unitsPerSecond }) }),
  );
}

/** The three jumps, optionally starting with a running speed in world units per second. */
function jumpArcs({ tucked, raised }: { tucked?: number; raised?: number } = {}): JumpArcs {
  return {
    lowTuck: jumpArc(poses.JumpTucked, LOW_TUCKED_CLIMB, tucked),
    highRaised: jumpArc(poses.JumpRaised, HIGH_RAISED_CLIMB, raised),
    lowRaised: jumpArc(poses.JumpRaised, LOW_RAISED_CLIMB, raised),
  };
}

const standing = jumpArcs();
const running = jumpArcs({ tucked: 108, raised: 54 });

/** A standing jump keeps the current speed and alerts nearby enemies. */
export function* standingJump(player: PlayerUnit): UnitSequence {
  player.sound(jump, SoundPriority.jump, 'the player jumps');
  player.broadcast(UnitSignal.Jump);
  yield* fly(player, standing);
}

/** A running jump sets its own horizontal speed. */
export function* runningJump(player: PlayerUnit): UnitSequence {
  player.sound(jump, SoundPriority.jump, 'the player jumps');
  yield* fly(player, running);
}

function* fly(player: PlayerUnit, arcs: JumpArcs): UnitSequence {
  yield* player.presentFrames(selectJumpArc(player, arcs));
  player.sound(landing, SoundPriority.footfall, 'the player lands');
  yield player.presentFrame(step(poses.WalkUpright, { milliseconds: 111 }));
  yield player.refresh();
}

/** Builds up the jump momentum, up to its cap, then picks the jump from it. */
export function selectJumpArc<Arc>(
  player: Pick<PlayerUnit, 'jumpMomentum' | 'game'>,
  jumps: Readonly<Record<keyof JumpArcs, Arc>>,
): Arc {
  const { momentumStep, momentumCap, longJumpMomentum } = player.game.rules.jump;

  player.jumpMomentum = Math.min(player.jumpMomentum + momentumStep, momentumCap);

  if (player.jumpMomentum < longJumpMomentum) {
    return jumps.lowTuck;
  }

  return player.jumpMomentum < momentumCap ? jumps.highRaised : jumps.lowRaised;
}
