import { jump, landing } from '../../../sounds/index.js';
import { SoundPriority } from '../../sound-priority.js';
import { sheet } from '../poses.js';
import { hop, motionOptions, step, type UnitFrame, type UnitMotion } from '../../shared/frames.js';
import type { PlayerUnit } from '../player.js';
import { Action } from './action.js';
import type { UnitSequence } from '../../unit-script.js';

const { poses } = sheet;

/** The climbs of the three jumps, each as the height gained on every update (27, 42 and 21 in all). */
/* eslint-disable @typescript-eslint/no-magic-numbers -- the original's heights, one per frame */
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
  launch: UnitMotion,
): readonly UnitFrame[] {
  return hop(climb).map((shift, index) =>
    step(pose, { shift, ...motionOptions(index === 0 ? launch : 'preserve') }),
  );
}

/** The three jumps, each taking off with `launch`. */
export function jumpArcs({ tucked, raised }: { tucked: UnitMotion; raised: UnitMotion }): JumpArcs {
  return {
    lowTuck: jumpArc(poses.JumpTucked, LOW_TUCKED_CLIMB, tucked),
    highRaised: jumpArc(poses.JumpRaised, HIGH_RAISED_CLIMB, raised),
    lowRaised: jumpArc(poses.JumpRaised, LOW_RAISED_CLIMB, raised),
  };
}

/** A jump: the momentum he has built picks how he flies. */
export abstract class Jump extends Action {
  protected abstract readonly arcs: JumpArcs;

  override *perform(): UnitSequence {
    this.takeOff();
    yield* this.player.presentFrames(selectJumpArc(this.player, this.arcs));

    // The landing sounds just before its pose.
    this.player.sound(landing, SoundPriority.footfall, 'the player lands');
    yield this.show(poses.WalkUpright, { hold: 2 });
    yield this.player.refresh();
  }

  /** What goes with leaving the ground. */
  protected takeOff(): void {
    this.player.sound(jump, SoundPriority.jump, 'the player jumps');
  }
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
