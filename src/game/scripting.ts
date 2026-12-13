/** A method has already performed its work before its generator yields this scheduling signal. */
export enum ScriptSignal {
  Continue,
  Pause,
  Wait,
}

export type ScriptSequence<Reply = void> = Generator<ScriptSignal, void, Reply | undefined>;
export type ScriptStatus = 'ready' | 'running' | 'waiting' | 'yielded' | 'finished' | 'cancelled';
export interface ScriptUpdate {
  readonly finished: boolean;
  readonly attemptedSteps: number;
}

/** Drives ordinary generator code. It knows nothing about spawning, poses or other game actions. */
export abstract class Script<Reply = void> {
  private sequence: ScriptSequence<Reply> | undefined;
  private pendingWork: (() => ScriptSignal) | undefined;
  private reply: Reply | undefined;
  private statusValue: ScriptStatus = 'ready';
  private executing = false;
  currentLabel: string | null = null;

  protected abstract execute(): ScriptSequence<Reply>;

  get status(): ScriptStatus {
    return this.statusValue;
  }

  protected respond(value: Reply): void {
    this.reply = value;
  }

  /** Attempt immediately; only a blocked operation is retained for the following simulation tick. */
  protected retry(operation: () => ScriptSignal): ScriptSignal {
    const signal = operation();

    this.pendingWork = signal === ScriptSignal.Wait ? operation : undefined;

    return signal;
  }

  tick(): ScriptUpdate {
    if (this.statusValue === 'finished' || this.statusValue === 'cancelled') {
      return { finished: true, attemptedSteps: 0 };
    }

    this.sequence ??= this.execute();
    this.statusValue = 'running';
    let attemptedSteps = 0;

    if (this.pendingWork) {
      const signal = this.pendingWork();

      attemptedSteps++;

      if (signal === ScriptSignal.Wait) {
        this.statusValue = 'waiting';

        return { finished: false, attemptedSteps };
      }

      this.pendingWork = undefined;

      if (signal === ScriptSignal.Pause) {
        this.statusValue = 'yielded';

        return { finished: false, attemptedSteps };
      }
    }

    for (;;) {
      const reply = this.reply;

      this.reply = undefined;
      this.executing = true;
      let next: IteratorResult<ScriptSignal, void>;

      try {
        next = this.sequence.next(reply);
      } finally {
        this.executing = false;
      }

      // An actor may replace its behavior from inside an action method. Close the old generator
      // only after next() returns: returning an executing generator would be reentrant.
      if (this.isCancelled()) {
        this.sequence.return();

        return { finished: true, attemptedSteps };
      }

      if (next.done) {
        this.statusValue = 'finished';
        this.currentLabel = null;

        return { finished: true, attemptedSteps };
      }

      attemptedSteps++;

      if (next.value === ScriptSignal.Continue) {
        continue;
      }

      this.suspend(next.value);

      return { finished: false, attemptedSteps };
    }
  }

  private suspend(signal: ScriptSignal): void {
    if (signal === ScriptSignal.Wait && !this.pendingWork) {
      throw new Error('A blocked script must supply its own retry operation');
    }

    this.statusValue = signal === ScriptSignal.Wait ? 'waiting' : 'yielded';
  }

  private isCancelled(): boolean {
    return this.statusValue === 'cancelled';
  }

  cancel(): void {
    if (this.statusValue === 'cancelled' || this.statusValue === 'finished') {
      return;
    }

    this.statusValue = 'cancelled';
    this.pendingWork = undefined;
    this.currentLabel = null;

    if (!this.executing) {
      this.sequence?.return();
    }
  }
}
