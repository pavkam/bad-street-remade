import type { ActorBehavior } from './action.js';
import type { ActorFrame, ActorSequence, BehaviorFactory } from './actor.js';
import { Script } from '../scripting.js';

class BehaviorScript extends Script {
  constructor(private readonly create: BehaviorFactory) {
    super();
  }

  protected override execute(): ActorSequence {
    return this.create();
  }
}

/**
 * The passes of a counted stretch of one action: `const barks = this.countedPasses(move.barks);`, then
 * `do { ... } while (barks.another());`. RULE (the original's loop tests after its second pass, so a
 * counted stretch never runs fewer than two passes): fewer than two is an error, not a second pass.
 */
export class PassCount {
  private passesDone = 0;

  constructor(private readonly passes: number) {
    if (!Number.isInteger(passes) || passes < LEAST_PASSES) {
      throw new RangeError(
        `A counted stretch runs at least ${String(LEAST_PASSES)} passes, not ${String(passes)}`,
      );
    }
  }

  /** Called after each pass: whether another follows. */
  another(): boolean {
    this.passesDone++;

    return this.passesDone < this.passes;
  }
}

const LEAST_PASSES = 2;

/** A running action that was set aside: where its script had got to. */
interface SuspendedAction {
  readonly sequence: Script;
  readonly frames: number;
  readonly lastFrame: ActorFrame | null;
}

/** What was set aside: a running action, or just the behavior to start again. */
export type SetAside = SuspendedAction | ActorBehavior;

/**
 * The action an actor is running: its behavior as a script, the frames it has presented, the action
 * set aside to resume (a running one, or just the behavior to start again) and the count of passes
 * its counted stretches share. It knows nothing of the entity or of what an action does.
 *
 * Three places run user code that can write back into the script while it is being changed, and the
 * order of the calls here is the original's because of them:
 * - `tick` runs the behavior, which calls verbs that start (`begin`, which cancels the script that is
 *   executing), resume, set aside or count passes;
 * - cancelling (`stop`, `start`, `restore`, `dispose`) runs the behavior's finally blocks, which can
 *   read the actor (so what the actor sets before a cancel, like the last selection on resume, comes first);
 * - a reaction's test (see Reactions) can install, remove or change reactions while it is asked.
 */
export class ActionScript {
  framesPresented = 0;
  /** Whether the action has removed its actor (reset when an action starts). */
  removed = false;
  lastFrame: ActorFrame | null = null;
  /** The behavior a reaction chose this update, which setAside keeps in place of the running one. */
  replacement: ActorBehavior | null = null;

  private sequence: Script | undefined;
  private behavior: ActorBehavior | null = null;
  private suspended: SetAside | null = null;
  private repetition: { remaining: number } | null = null;

  get running(): boolean {
    return this.sequence !== undefined;
  }

  /** A new selection's behavior starts, and starts the shared pass count again. */
  begin(behavior: ActorBehavior): void {
    this.repetition = null;
    this.replace(behavior);
  }

  /** Starts the behavior in place of the running one; a set-aside script that is running goes. */
  replace(behavior: ActorBehavior): void {
    if (
      this.suspended &&
      'sequence' in this.suspended &&
      this.sequence === this.suspended.sequence
    ) {
      this.sequence = undefined;
    }

    this.behavior = behavior;
    this.start();
  }

  start(): void {
    this.stop();
    this.framesPresented = 0;
    this.removed = false;
    this.lastFrame = null;

    if (!this.behavior) {
      throw new Error('Actor has no behavior');
    }

    this.sequence = new BehaviorScript(this.behavior.create);
  }

  stop(): void {
    this.sequence?.cancel();
    this.sequence = undefined;
  }

  /** Runs the script to its next pause. */
  tick(): void {
    this.sequence?.tick();
  }

  /** A frame was presented. */
  notePresented(frame: ActorFrame): void {
    this.lastFrame = frame;
    this.framesPresented++;
  }

  /** Keeps the action this update is replacing (or, with none, the running one) to resume later. */
  setAside(): void {
    if (this.replacement) {
      this.suspended = this.replacement;
    } else if (this.sequence) {
      this.suspended = {
        sequence: this.sequence,
        frames: this.framesPresented,
        lastFrame: this.lastFrame,
      };
    }
  }

  /** Keeps a behavior to start again when the actor resumes. */
  setAsideBehavior(behavior: ActorBehavior): void {
    this.suspended = behavior;
  }

  /**
   * Takes back the action that was set aside, without running it yet (the actor sets its last selection
   * in between, before the running script is cancelled).
   */
  takeSetAside(): SetAside {
    const suspended = this.suspended;

    if (!suspended) {
      throw new Error('Actor has no suspended action');
    }

    this.suspended = null;

    return suspended;
  }

  /** Goes back to an action taken with takeSetAside: the script where it left off, or a fresh start. */
  restore(suspended: SetAside): void {
    if ('sequence' in suspended) {
      this.stop();
      this.sequence = suspended.sequence;
      this.framesPresented = suspended.frames;
      this.lastFrame = suspended.lastFrame;
    } else {
      this.replace(suspended);
    }
  }

  /** Stops the script and cancels a set-aside one. */
  dispose(): void {
    this.stop();

    if (this.suspended && 'sequence' in this.suspended) {
      this.suspended.sequence.cancel();
    }

    this.suspended = null;
  }

  /**
   * Whether another pass of a counted stretch follows, after `passes` passes in all. The count is one
   * per actor, carried from stretch to stretch, and only a new selection (begin) starts it again: a
   * reaction that replaces the action in the middle of a count does not, so the next stretch carries
   * on with what is left. The original does the same, and the shipped moves depend on it: the
   * granny's patrol laps are used up by the shakes, hovers and turns inside its reward check; the
   * gorilla's throws leave their count to its retreat walks; the scalper's player encounter, which a
   * reaction starts, finishes the walks its patrol had begun.
   *
   * A stretch that an interruption can set aside and take up again also needs it, because the
   * interrupting selection starts the count again and the resumed stretch then counts from its start
   * (more passes than it had left): the mafioso's strikes and retreat walks, which the player's jump
   * sets aside (`briefInterruption`, which resumes). A count local to the stretch would carry on where
   * it was. The trace over the tapes found none of these stretches taken up again, so it missed
   * it; the pins that play it do (actor lifecycle street 4 entry 0 seed 5 and the two-player
   * alternation digest).
   * A stretch that starts fresh and that nothing takes up again counts with `countedPasses`.
   */
  carriedCountLeft(passes: number): boolean {
    // The count is stored as the passes after the first two (the first call sets it, true).
    if (!this.repetition) {
      this.repetition = { remaining: passes - 2 };

      return true;
    }

    if (this.repetition.remaining > 0) {
      this.repetition.remaining--;

      return true;
    }

    this.repetition = null;

    return false;
  }
}
