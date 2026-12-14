/**
 * Where each screen line lives in the work buffers. The street rows slide through the buffer as
 * the camera scrolls; a line that would run off its end restarts at a fixed offset after its
 * bytes are copied there. Lines above the street never move.
 */
export interface WorkRowLayout {
  /** Pixels per screen line before any scrolling. */
  readonly stride: number;
  /** Pixels every street line advances per scroll step. */
  readonly step: number;
  /** A street line whose offset passes this restarts. */
  readonly limit: number;
  /** Where a restarted line begins. */
  readonly restart: number;
  /** Pixels copied to the restart offset when a line restarts. */
  readonly copyUnits: number;
}

/**
 * Both profiles keep one pixel per entry. A line is 320 pixels, a scroll step is one tile (eight
 * pixels) and a street line restarts after the 64000th pixel of the buffer. (The original packed
 * CGA four pixels a byte and EGA eight to a unit; the same recurrence ran in those units.)
 */
export const WORK_ROWS: WorkRowLayout = {
  stride: 320,
  step: 8,
  limit: 64000,
  restart: 10240,
  copyUnits: 312,
};

/**
 * Entries in a work layer: a street line may pass the limit by one scroll step before it
 * restarts, and a whole line is read or written from that offset.
 */
export const WORK_BUFFER_PIXELS = WORK_ROWS.limit + WORK_ROWS.step + WORK_ROWS.stride;

/** The first line that scrolls with the street; the rows above it hold the HUD. */
const FIRST_STREET_LINE = 32;
const SCREEN_LINES = 200;

/** Called when a line restarts, with the offset it reached and the offset it restarts at. */
export type RowRestart = (from: number, to: number, units: number) => void;

export class WorkRows {
  private steps = 0;
  /** The scroll step at which each street line last restarted, if it has. */
  private readonly restartedAt: (number | undefined)[] = Array.from(
    { length: SCREEN_LINES },
    () => undefined,
  );

  constructor(private readonly layout: WorkRowLayout) {}

  /** The offset of the first unit of `line` in the work buffers. */
  offsetOf(line: number): number {
    const { stride, step, restart } = this.layout;
    const restarted = this.restartedAt[line];

    if (line < FIRST_STREET_LINE) {
      return line * stride;
    }

    return restarted === undefined
      ? line * stride + this.steps * step
      : restart + (this.steps - restarted) * step;
  }

  /** Move every street line one step along its buffer. */
  scroll(onRestart: RowRestart): void {
    const { limit, restart, copyUnits } = this.layout;

    this.steps++;

    for (let line = FIRST_STREET_LINE; line < SCREEN_LINES; line++) {
      const offset = this.offsetOf(line);

      if (offset > limit) {
        onRestart(offset, restart, copyUnits);
        this.restartedAt[line] = this.steps;
      }
    }
  }
}
