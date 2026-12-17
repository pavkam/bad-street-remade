const LEAST_PASSES = 2;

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
