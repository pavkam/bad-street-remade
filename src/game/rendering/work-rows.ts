/**
 * Where each screen line lives in the work buffers. The street rows slide through the buffer as
 * the camera scrolls; a line that would run off its end restarts at a fixed offset after its
 * bytes are copied there. Lines above the street never move.
 */
export interface WorkRowLayout {
  /** Buffer units per screen line before any scrolling. */
  readonly stride: number;
  /** Units every street line advances per scroll step. */
  readonly step: number;
  /** A street line whose offset passes this restarts. */
  readonly limit: number;
  /** Where a restarted line begins. */
  readonly restart: number;
  /** Units copied to the restart offset when a line restarts. */
  readonly copyUnits: number;
}

/** CGA packs four pixels a byte in 80-byte lines; a street line restarts after 0x3e80. */
export const CGA_WORK_ROWS: WorkRowLayout = {
  stride: 80,
  step: 2,
  limit: 0x3e80,
  restart: 0xa00,
  copyUnits: 78,
};
/** The EGA work buffer keeps one pixel per entry: 320 to a line, and a step is eight pixels. */
export const EGA_WORK_ROWS: WorkRowLayout = {
  stride: 320,
  step: 8,
  limit: 64000,
  restart: 0x500 * 8,
  copyUnits: 39 * 8,
};

/** The first line that scrolls with the street; the rows above it hold the HUD. */
export const FIRST_STREET_LINE = 32;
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
