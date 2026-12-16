import { expect, test } from 'playwright/test';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { openGame } from './page.mjs';

// The promenade (src/examples/promenade), a street written from docs/authoring-streets.md alone, in a
// page of its own bundled by tools/build-page.mjs: from the title menu to its end gate. It has no
// enemy, so a player who holds the right arrow reaches the gate, the street clears and the next street
// (the original's second) is entered: the stage number on the panel goes from 1 to 2.
const root = fileURLToPath(new URL('../../', import.meta.url));
const built = spawnSync(
  process.execPath,
  ['tools/build-page.mjs', 'src/examples/promenade/page.ts', 'dist/promenade-page.js'],
  { cwd: root, encoding: 'utf8' },
);
const SECOND = 1000;
const LONGEST_WALK_SECONDS = 50;

for (const profile of ['cga', 'ega']) {
  test(`${profile}: the promenade is played from the menu to its end gate and hands on`, async ({
    page,
  }) => {
    expect(built.status, built.stderr).toBe(0);

    const errors = [];

    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));

    const url = new URL('dist/promenade-page.html', process.env.BADSTR_URL).href;

    await openGame(page, profile, url);
    await page.clock.runFor(6.5 * SECOND);
    await page.keyboard.press('Digit4');
    await page.clock.runFor(6 * SECOND);

    const stage = () => page.evaluate(() => globalThis.promenade.stageNumber());

    expect(await stage()).toBe(1);
    // The clock started from the promenade's minute (the original's first street has 160 seconds).
    const seconds0 = await page.evaluate(() => globalThis.promenade.secondsRemaining());

    expect(seconds0).toBeGreaterThan(0);
    expect(seconds0).toBeLessThanOrEqual(60);
    await page.keyboard.down('ArrowRight');

    let seconds = 0;

    while ((await stage()) === 1 && seconds < LONGEST_WALK_SECONDS) {
      await page.clock.runFor(SECOND);
      seconds++;
    }

    expect(await stage(), `after ${seconds} s of walking`).toBe(2);
    // The walk took the street's length, not a jump: the gate is a few seconds away.
    expect(seconds).toBeGreaterThan(3);
    expect(errors).toEqual([]);
  });
}
