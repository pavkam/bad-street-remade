import { expect, test } from 'playwright/test';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { openGame, readFrame } from './page.mjs';

// The Lurker example (src/examples/lurker) in a page of its own, bundled by tools/build-page.mjs:
// its family's pictures, its sound and its street reach the real page.
const root = fileURLToPath(new URL('../../', import.meta.url));
const built = spawnSync(
  process.execPath,
  [
    'tools/build-page.mjs',
    'src/examples/lurker/page.ts',
    'dist/lurker-page.js',
    'lurker=examples/lurker/pictures',
    'sounds:lurker=examples/lurker/sounds',
  ],
  { cwd: root, encoding: 'utf8' },
);

for (const profile of ['cga', 'ega']) {
  test(`${profile}: the page of the Lurker's street draws the street and the Lurker`, async ({
    page,
  }, info) => {
    expect(built.status, built.stderr).toBe(0);

    const errors = [];

    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));

    const url = new URL('dist/lurker-page.html', process.env.BADSTR_URL).href;
    const canvas = await openGame(page, profile, url);

    await page.clock.runFor(6500);
    await page.keyboard.press('Digit4');
    await page.clock.runFor(3000);
    const early = await readFrame(canvas);

    await page.clock.runFor(8000);
    const later = await readFrame(canvas);

    await canvas.screenshot({ path: info.outputPath(`lurker-${profile}.png`) });
    expect(errors).toEqual([]);
    expect(later.sha256).not.toEqual(early.sha256);
  });
}
