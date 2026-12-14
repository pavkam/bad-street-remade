import assert from 'node:assert/strict';
import test from 'node:test';
import { WORK_ROWS, WorkRows } from '../dist/game/rendering/work-rows.js';

// The original kept one stored offset per line and advanced each by hand, in bytes of four CGA
// pixels or units of eight EGA pixels. The row model must give the same offsets (as pixels) and
// the same restart copies for every step of a long scroll.
const layouts = {
  cga: { pixels: 4, stride: 80, step: 2, limit: 0x3e80, restart: 0xa00, copyUnits: 78 },
  ega: { pixels: 8, stride: 40, step: 1, limit: 8000, restart: 0x500, copyUnits: 39 },
};

for (const [name, layout] of Object.entries(layouts)) {
  test(`${name} work rows follow the stored-offset recurrence for 12000 scroll steps`, () => {
    const rows = new WorkRows(WORK_ROWS);
    const stored = Array.from({ length: 200 }, (_, line) => line * layout.stride);

    for (let step = 0; step < 12000; step++) {
      const expectedRestarts = [];

      for (let line = 32; line < 200; line++) {
        let offset = stored[line] + layout.step;

        if (offset > layout.limit) {
          expectedRestarts.push([
            offset * layout.pixels,
            layout.restart * layout.pixels,
            layout.copyUnits * layout.pixels,
          ]);
          offset = layout.restart;
        }

        stored[line] = offset;
      }

      const restarts = [];

      rows.scroll((from, to, units) => restarts.push([from, to, units]));
      assert.deepEqual(restarts, expectedRestarts, `restarts at step ${step}`);

      for (let line = 0; line < 200; line++) {
        assert.equal(
          rows.offsetOf(line),
          stored[line] * layout.pixels,
          `line ${line} at step ${step}`,
        );
      }
    }
  });
}
