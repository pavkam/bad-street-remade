import { wrapPage } from '../world.js';
import { requiredAt } from '../../utils.js';
import { headingOf } from '../facing.js';
import { Interruption, partnerOf } from '../state.js';
import type { GameSound } from '../../sounds/game-sound.js';
import type { ActionSelection } from '../action.js';
import { Actor, type ActorFrame, type ActorSequence } from '../actor.js';
import { type Strike } from '../../combat/index.js';
import { InteractionId } from '../../combat/hits.js';
import { step } from '../shared/frames.js';

/** What a straight projectile does: its picture and speed each update, what it hits and the sounds it makes. */
interface ProjectileMove {
  readonly flight: ActorFrame;
  readonly hit: Strike;
  readonly hitSound?: GameSound;
  readonly expirySound?: GameSound;
}

/** The rows a flying piece falls in one step; each step takes one of them at random, by its place here. */
const FLYING_PIECE_DROPS: readonly number[] = Object.values({
  quickest: 18,
  quick: 14,
  slow: 10,
  slowest: 6,
});

/** A flying piece keeps moving on its own for this many frames after each vertical step (see `MotionFrames`). */
const MOTION_FRAMES_AFTER_STEP = 20;
/** The top of the play area: a flying piece that has risen above this row is out of play (rows count down the screen). */
const CEILING_ROW = 20;

/**
 * What an enemy throws or swings: it cannot be hit, strikes by itself and then goes. One that flies
 * straight ahead (the purse, the invisible projectile, whatever a family brings) plays
 * `flyFromStart`: a step an update until its hit lands (with the hit sound) or it leaves the screen
 * (with the expiry sound). One that drops at random as it flies (the ball, the banana) uses the rows below.
 */
export abstract class Projectile extends Actor {
  /** What a plain throw does when it appears: fly until it hits. It has no other start. */
  protected flyFromStart(move: ProjectileMove): ActionSelection {
    return this.select(() => this.flyUnbroken(move), 'spawn:default');
  }

  private *flyUnbroken(move: ProjectileMove): ActorSequence {
    this.setInterruption(Interruption.ByNothing);
    yield* this.flyUntilHit(move);
  }

  protected *flyUntilHit(move: ProjectileMove): ActorSequence {
    this.leaveAtScreenEdge(() => this.expire(move));

    do {
      yield this.presentFrame(move.flight);
    } while (!this.strike(move.hit));

    this.sound(move.hitSound);
    yield this.remove();
  }

  /**
   * Chooses, at random, which of the vertical steps a thrown piece takes each update; the piece
   * keeps it. No other piece can read it: two thrown pieces are never alive together (the room for
   * a piece holds one, tests/effect-shared-values.test.mjs).
   */
  chooseRandomHeightPhase(): number {
    return this.game.randomInteger(FLYING_PIECE_DROPS.length);
  }

  /** Moves the actor by the current vertical motion step (wrapping within a page) and restarts its motion phase. */
  applyRandomHeightOffsetAndResetMotionPhase(phase: number): void {
    const actor = this.state;

    // A ball that drops past the page's bottom row comes back at its top.
    actor.y = wrapPage(requiredAt(FLYING_PIECE_DROPS, phase) + actor.y);
    actor.motion.framesLeft = MOTION_FRAMES_AFTER_STEP;
  }

  /** Whether the actor has risen above the ceiling row (rows count down the screen, so smaller is higher). */
  isAboveHighRowLimit(): boolean {
    return this.state.y < CEILING_ROW;
  }

  /** The motion heads the way the partner faces. */
  copyPartnerMovementFacing(): void {
    this.state.motion.speed =
      Math.abs(this.state.motion.speed) * headingOf(partnerOf(this.state).facing);
  }

  private *expire(move: ProjectileMove): ActorSequence {
    this.sound(move.expirySound);
    yield this.remove();
  }
}

/** How the granny's purse and the invisible projectile fly; each shows its own `thrownFirst` pose. */
export const STRAIGHT_THROW: ProjectileMove = {
  flight: step('thrownFirst', { speed: 18 }),
  hit: { definition: InteractionId.ThrownObjectHit, contactAhead: null },
};
