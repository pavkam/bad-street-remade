import type { UnitBehavior } from './action.js';
import { unitScript, type UnitScript } from './unit-script.js';
import type { UnitFrame } from './shared/frames.js';

/** A running action that was set aside: where its script had got to. */
interface SuspendedAction {
  readonly sequence: UnitScript;
  readonly frames: number;
  readonly lastFrame: UnitFrame | null;
}

/** What was set aside: a running action, or just the behavior to start again. */
type SetAside = SuspendedAction | UnitBehavior;

/**
 * The action a unit is running: its behavior as a script, the frames it has presented, the action
 * set aside to resume (a running one, or just the behavior to start again) and the count of passes
 * its counted stretches share. It knows nothing of the unit or of what an action does.
 *
 * Three places run user code that can write back into the script while it is being changed, and the
 * order of the calls here matters because of them:
 * - `tick` runs the behavior, which calls verbs that start (`begin`, which cancels the script that is
 *   executing), resume, set aside or count passes;
 * - cancelling (`stop`, `start`, `restore`, `dispose`) runs the behavior's finally blocks, which can
 *   read the unit (so what the unit sets before a cancel, like the last selection on resume, comes first);
 * - a reaction's test (see Reactions) can install, remove or change reactions while it is asked.
 */
export interface ActionScript {
  framesPresented: number;
  removed: boolean;
  lastFrame: UnitFrame | null;
  replacement: UnitBehavior | null;
  readonly sequence: UnitScript | undefined;
  readonly running: boolean;
  begin(behavior: UnitBehavior): void;
  replace(behavior: UnitBehavior): void;
  start(): void;
  stop(): void;
  tick(): void;
  notePresented(frame: UnitFrame): void;
  setAside(): void;
  setAsideBehavior(behavior: UnitBehavior): void;
  takeSetAside(): SetAside;
  restore(suspended: SetAside): void;
  dispose(): void;
  carriedCountLeft(passes: number): boolean;
}

/** Start an independent action with its own suspension and repetition state. */
export function actionScript(): ActionScript {
  let sequence: UnitScript | undefined;
  let selected: UnitBehavior | null = null;
  let saved: SetAside | null = null;
  let repetition: { remaining: number } | null = null;
  const script: ActionScript = {
    framesPresented: 0,
    removed: false,
    lastFrame: null,
    replacement: null,
    get sequence() {
      return sequence;
    },

    get running(): boolean {
      return sequence !== undefined;
    },

    /** A new selection's behavior starts, and starts the shared pass count again. */
    begin(behavior: UnitBehavior): void {
      repetition = null;
      script.replace(behavior);
    },

    /** Starts the behavior in place of the running one; a set-aside script that is running goes. */
    replace(behavior: UnitBehavior): void {
      if (saved && 'sequence' in saved && sequence === saved.sequence) {
        sequence = undefined;
      }

      selected = behavior;
      script.start();
    },

    start(): void {
      script.stop();
      script.framesPresented = 0;
      script.removed = false;
      script.lastFrame = null;

      if (!selected) {
        throw new Error('Unit has no behavior');
      }

      sequence = unitScript(selected.create);
    },

    stop(): void {
      sequence?.cancel();
      sequence = undefined;
    },

    /** Runs the script to its next pause. */
    tick(): void {
      sequence?.tick();
    },

    /** A frame was presented. */
    notePresented(frame: UnitFrame): void {
      script.lastFrame = frame;
      script.framesPresented++;
    },

    /** Keeps the action this update is replacing (or, with none, the running one) to resume later. */
    setAside(): void {
      if (script.replacement) {
        saved = script.replacement;
      } else if (sequence) {
        saved = {
          sequence,
          frames: script.framesPresented,
          lastFrame: script.lastFrame,
        };
      }
    },

    /** Keeps a behavior to start again when the unit resumes. */
    setAsideBehavior(behavior: UnitBehavior): void {
      saved = behavior;
    },

    /**
     * Takes back the action that was set aside, without running it yet (the unit sets its last selection
     * in between, before the running script is cancelled).
     */
    takeSetAside(): SetAside {
      const suspended = saved;

      if (!suspended) {
        throw new Error('Unit has no suspended action');
      }

      saved = null;

      return suspended;
    },

    /** Goes back to an action taken with takeSetAside: the script where it left off, or a fresh start. */
    restore(suspended: SetAside): void {
      if ('sequence' in suspended) {
        script.stop();
        sequence = suspended.sequence;
        script.framesPresented = suspended.frames;
        script.lastFrame = suspended.lastFrame;
      } else {
        script.replace(suspended);
      }
    },

    /** Stops the script and cancels a set-aside one. */
    dispose(): void {
      script.stop();

      if (saved && 'sequence' in saved) {
        saved.sequence.cancel();
      }

      saved = null;
    },

    /**
     * Whether another pass of a counted stretch follows, after `passes` passes in all. The count is one
     * per unit, carried from stretch to stretch, and only a new selection (begin) starts it again: a
     * reaction that replaces the action in the middle of a count does not, so the next stretch carries
     * on with what is left. The shipped moves depend on it: the
     * granny's patrol laps are used up by the shakes, hovers and turns inside its reward check; the
     * gorilla's throws leave their count to its retreat walks; the scalper's player encounter, which a
     * reaction starts, finishes the walks its patrol had begun.
     *
     * A stretch that an interruption can set aside and take up again also needs it, because the
     * interrupting selection starts the count again and the resumed stretch then counts from its start
     * (more passes than it had left): the mafioso's strikes and retreat walks, which the player's jump
     * sets aside (`briefInterruption`, which resumes). A count local to the stretch would carry on where
     * it was. The trace over the tapes found none of these stretches taken up again, so it missed
     * it; the pins that play it do (unit lifecycle street 4 entry 0 seed 5 and the two-player
     * alternation digest).
     * A stretch that starts fresh and that nothing takes up again counts with `countedPasses`.
     */
    carriedCountLeft(passes: number): boolean {
      // The count is stored as the passes after the first two (the first call sets it, true).
      if (!repetition) {
        repetition = { remaining: passes - 2 };

        return true;
      }

      if (repetition.remaining > 0) {
        repetition.remaining--;

        return true;
      }

      repetition = null;

      return false;
    },
  };

  return script;
}
