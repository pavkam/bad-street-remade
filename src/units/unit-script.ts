/** What an action's script yields: its step has already been performed. */
export enum UnitBeat {
  /** Carry on in the same update. */
  Continue,
  /** Carry on in the next update. */
  Pause,
}

/** An action's script: the steps of one move, which yields its beats and may hand back a `Result`. */
export type UnitSequence<Result = void> = Generator<UnitBeat, Result, undefined>;

/** What makes the script of an action when it starts. */
export type BehaviorFactory = () => UnitSequence;

type UnitScriptStatus = 'ready' | 'running' | 'yielded' | 'finished' | 'cancelled';

/**
 * Runs one action's generator a step at a time. A behavior replaces itself from inside its own step
 * (a reaction, `begin`, a resume), so a cancel that arrives while the generator runs is carried out
 * once `next()` returns: returning an executing generator would be reentrant.
 */
export interface UnitScript {
  readonly status: UnitScriptStatus;
  tick(): void;
  cancel(): void;
}

/** Start an independent generator that can be cancelled during a step. */
export function unitScript(create: BehaviorFactory): UnitScript {
  if (typeof create !== 'function') {
    throw new TypeError('create must be a function');
  }

  let sequence: UnitSequence | undefined;
  let statusValue: UnitScriptStatus = 'ready';
  let executing = false;

  function isCancelled(): boolean {
    return statusValue === 'cancelled';
  }

  const script: UnitScript = {
    get status(): UnitScriptStatus {
      return statusValue;
    },

    /** Runs the script to its next pause. */
    tick(): void {
      if (statusValue === 'finished' || statusValue === 'cancelled') {
        return;
      }

      sequence ??= create();
      statusValue = 'running';

      for (;;) {
        executing = true;
        let next: IteratorResult<UnitBeat, void>;

        try {
          next = sequence.next();
        } finally {
          executing = false;
        }

        if (isCancelled()) {
          sequence.return();

          return;
        }

        if (next.done) {
          statusValue = 'finished';

          return;
        }

        if (next.value === UnitBeat.Pause) {
          statusValue = 'yielded';

          return;
        }
      }
    },

    /** Stops the script, running the clean-up of the step it is at; it never runs again. */
    cancel(): void {
      if (isCancelled() || statusValue === 'finished') {
        return;
      }

      statusValue = 'cancelled';

      if (!executing) {
        sequence?.return();
      }
    },
  };

  return script;
}
