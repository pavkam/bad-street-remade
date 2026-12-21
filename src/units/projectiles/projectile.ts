import type { UnitContext } from '../index.js';
import type { UnitState } from '../state.js';
import { simulationSteps } from '../../timing.js';
import { PROJECTILE_CEILING_ROW, wrapPage } from '../../geometry.js';
import { requiredAt } from '../../utils.js';
import { headingOf } from '../facing.js';
import { Interruption, partnerOf } from '../state.js';
import type { ActionSelection } from '../action.js';
import { baseUnit, type Unit } from '../unit.js';
import { type Hit, hit } from '../hit.js';
import { Impact } from '../impact.js';
import { step, type UnitFrame } from '../shared/frames.js';
import type { UnitSequence } from '../unit-script.js';

/** What a straight projectile does: its picture and speed each update, and what it hits. */
interface ProjectileMove {
  readonly flight: UnitFrame;
  readonly hit: Hit;
}

/** The rows a flying piece falls in one step; each step takes one of them at random, by its place here. */
const FLYING_PIECE_DROPS: readonly number[] = Object.values({
  quickest: 18,
  quick: 14,
  slow: 10,
  slowest: 6,
});

/** A flying piece keeps moving on its own for this many milliseconds after each vertical step (see `MotionFrames`). */
const MOTION_AFTER_STEP_MS = 1111;

/**
 * What an enemy throws: it cannot be hit, strikes by itself and then goes. One that flies
 * straight ahead (the purse, the invisible projectile, whatever a family brings) plays
 * `flyFromStart`: a step an update until its hit lands or it leaves the screen. One that drops at
 * random as it flies (the ball, the banana) uses the rows below.
 */
export interface Projectile extends Unit {
  flyFromStart(move: ProjectileMove): ActionSelection;
  flyUntilHit(move: ProjectileMove): UnitSequence;
  chooseRandomHeightPhase(): number;
  applyRandomHeightOffsetAndResetMotionPhase(phase: number, drops?: readonly number[]): void;
  isAboveHighRowLimit(): boolean;
  copyPartnerMovementFacing(): void;
}

/** Build the movement of a thrown object. */
export function projectile(game: UnitContext, state: UnitState): Projectile {
  const actor = Object.assign(baseUnit(game, state), {
    /** What a plain throw does when it appears: fly until it hits. It has no other start. */
    flyFromStart(move: ProjectileMove): ActionSelection {
      return actor.select(() => actor.flyUnbroken(move), 'spawn:default');
    },

    *flyUnbroken(move: ProjectileMove): UnitSequence {
      actor.setInterruption(Interruption.ByNothing);
      yield* actor.flyUntilHit(move);
    },

    *flyUntilHit(move: ProjectileMove): UnitSequence {
      actor.leaveAtScreenEdge();

      do {
        yield actor.presentFrame(move.flight);
      } while (!actor.strike(move.hit));

      yield actor.remove();
    },

    /**
     * Chooses, at random, which of the vertical steps a thrown piece takes each update; the piece
     * keeps it. No other piece can read it: two thrown pieces are never alive together (the room for
     * a piece holds one, tests/effect-shared-values.test.mjs).
     */
    chooseRandomHeightPhase(): number {
      return actor.game.randomInteger(FLYING_PIECE_DROPS.length);
    },

    /**
     * Moves the unit down by its vertical step (wrapping within a page) and restarts its motion phase.
     * A piece that flies more gently names its own `drops`, as many as the shared ones.
     */
    applyRandomHeightOffsetAndResetMotionPhase(phase: number, drops = FLYING_PIECE_DROPS): void {
      const unit = actor.state;

      // A ball that drops past the page's bottom row comes back at its top.
      unit.y = wrapPage(requiredAt(drops, phase) + unit.y);
      unit.motion.framesLeft = simulationSteps(MOTION_AFTER_STEP_MS);
    },

    /** Whether the unit has risen above the ceiling row (rows count down the screen, so smaller is higher). */
    isAboveHighRowLimit(): boolean {
      return actor.state.y < PROJECTILE_CEILING_ROW;
    },

    /** The motion heads the way the partner faces. */
    copyPartnerMovementFacing(): void {
      actor.state.motion.speed =
        Math.abs(actor.state.motion.speed) * headingOf(partnerOf(actor.state).facing);
    },
  });

  return actor;
}

/** How the granny's purse and the invisible projectile fly and strike; each shows its own `thrownFirst` pose. */
export const STRAIGHT_THROW: ProjectileMove = {
  flight: step('thrownFirst', { unitsPerSecond: 324 }),
  hit: hit(Impact.Combination, { height: 32, near: 10, far: 40, damage: 2 }),
};
