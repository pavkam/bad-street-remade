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
export class UnitScript {
  private sequence: UnitSequence | undefined;
  private statusValue: UnitScriptStatus = 'ready';
  private executing = false;

  constructor(private readonly create: BehaviorFactory) {}

  get status(): UnitScriptStatus {
    return this.statusValue;
  }

  /** Runs the script to its next pause. */
  tick(): void {
    if (this.statusValue === 'finished' || this.statusValue === 'cancelled') {
      return;
    }

    this.sequence ??= this.create();
    this.statusValue = 'running';

    for (;;) {
      this.executing = true;
      let next: IteratorResult<UnitBeat, void>;

      try {
        next = this.sequence.next();
      } finally {
        this.executing = false;
      }

      if (this.isCancelled()) {
        this.sequence.return();

        return;
      }

      if (next.done) {
        this.statusValue = 'finished';

        return;
      }

      if (next.value === UnitBeat.Pause) {
        this.statusValue = 'yielded';

        return;
      }
    }
  }

  /** Stops the script, running the clean-up of the step it is at; it never runs again. */
  cancel(): void {
    if (this.isCancelled() || this.statusValue === 'finished') {
      return;
    }

    this.statusValue = 'cancelled';

    if (!this.executing) {
      this.sequence?.return();
    }
  }

  private isCancelled(): boolean {
    return this.statusValue === 'cancelled';
  }
}
