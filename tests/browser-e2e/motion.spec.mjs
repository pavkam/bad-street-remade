import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';
import { expect, test } from 'playwright/test';

test('motion studio scrubs a stride offline and exposes the selected drawing and clip', async ({
  page,
}, info) => {
  const out = info.outputPath('motion');

  execFileSync(process.execPath, [
    'tools/motion/index.mjs',
    '--unit',
    'player',
    '--poses',
    'WalkLongStride,WalkKneesBent',
    '--speed',
    '54',
    '--extract',
    '--viewer',
    '--out',
    out,
  ]);
  await page.setViewportSize({ width: 390, height: 820 });
  await page.goto(pathToFileURL(join(out, 'index.html')).href);
  await expect(page.locator('#file')).toHaveText('player/walk-long-stride.png');
  await expect(page.locator('#sample')).toHaveAttribute('href', /right\/0000\.png$/);
  await page.locator('#strip button').nth(1).click();
  await expect(page.locator('#file')).toHaveText('player/walk-heel-lift.png');
  await expect(page.locator('#source')).toHaveAttribute('download', 'walk-heel-lift.png');
  const canvas = page.locator('canvas');
  const first = await canvas.screenshot();

  await page.locator('#ghost').check();
  await expect.poll(async () => first.equals(await canvas.screenshot())).toBe(false);
  await page.locator('#left').click();
  await expect(page.locator('#sample')).toHaveAttribute('href', /left\/0000\.png$/);
  await expect(page.locator('#json')).toHaveAttribute('download', /left\.json$/);
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#number')).toContainText('Sample 2 /');
  await page.locator('#loop').uncheck();
  await page.locator('#speed').selectOption('2');
  await page.locator('#play').click();
  await expect(page.locator('#play')).toHaveText('Play');
  await expect(page.locator('#slider')).toHaveJSProperty(
    'value',
    await page.locator('#slider').getAttribute('max'),
  );
  expect(await page.locator('html').evaluate((root) => root.scrollWidth)).toBe(390);
});
