import { expect, test } from 'playwright/test';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { readFrame } from './page.mjs';
import { seededRandom } from './seeded-random.mjs';

test.beforeAll(() => {
  const built = spawnSync(process.execPath, ['tools/build/build-lab.mjs'], {
    cwd: fileURLToPath(new URL('../../', import.meta.url)),
    encoding: 'utf8',
  });

  expect(built.status, built.stderr).toBe(0);
});

async function openLab(page) {
  await page.addInitScript(`Math.random = (${seededRandom})();`);
  await page.clock.install({ time: new Date('2000-01-01T12:00:00Z') });
  await page.clock.pauseAt(new Date('2000-01-01T13:00:00Z'));
  await page.goto(new URL('dist/punch-lab.html', process.env.BADSTR_URL).href);
}

test('Punch Lab admits a volunteer, changes an attack and restarts on a clean screen', async ({
  page,
}) => {
  const errors = [];

  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  await openLab(page);
  const start = page.locator('#start');
  const spawn = page.locator('#spawn');
  const canvas = page.locator('#game');
  const entrance = page.locator('#entrance');
  const feedback = page.locator('#feedback');
  const up = page.locator('#up');

  await expect(spawn).toBeDisabled();
  await start.click();
  await page.selectOption('#opponent', 'Gorilla');
  await expect(entrance).toHaveValue('right');
  await expect(entrance).toBeDisabled();
  await spawn.click();
  await expect(canvas).toBeFocused();
  await page.clock.runFor(5100);
  await expect(feedback).toHaveText('Gorilla entered from the right.');
  const before = await readFrame(canvas);

  await up.selectOption('Spin kick');
  await expect(canvas).toBeFocused();
  await page.keyboard.down('ArrowUp');
  await page.keyboard.down('Enter');
  await page.clock.runFor(400);
  await page.keyboard.up('Enter');
  await page.keyboard.up('ArrowUp');
  expect((await readFrame(canvas)).sha256).not.toEqual(before.sha256);

  await page.locator('#end').click();
  await page.clock.runFor(350);
  await expect(spawn).toBeDisabled();
  await expect(start).toHaveText('Restart');
  await start.click();
  await expect(up).toHaveValue('Spin kick');
  await page.selectOption('#opponent', 'Thug');
  await entrance.selectOption('left');
  await spawn.click();
  await page.clock.runFor(5100);
  await expect(feedback).toHaveText('Thug entered from the left.');
  expect(errors).toEqual([]);
});

test('clicking the ring after a lost Up release matches a normal jump, while holding Up keeps jumping', async ({
  page,
}) => {
  await openLab(page);
  const canvas = page.locator('#game');
  const start = page.locator('#start');

  async function jump(release) {
    await start.click();
    await expect(canvas).toBeFocused();
    await page.clock.runFor(5000);
    await page.keyboard.down('ArrowUp');
    await page.clock.runFor(200);
    const jumping = await readFrame(canvas);

    await release?.();

    // Compare whole pictures on the same clock, including the landing and the next two jumps.
    const frames = [];

    for (const delay of [400, 160, 160, 160, 160, 160]) {
      await page.clock.runFor(delay);
      frames.push((await readFrame(canvas)).sha256);
    }

    await page.keyboard.up('ArrowUp');
    await page.locator('#end').click();
    await page.clock.runFor(400);
    await expect(start).toBeEnabled();

    return { jumping, frames };
  }

  const released = await jump(() => page.keyboard.up('ArrowUp'));
  const held = await jump();
  const recovered = await jump(() => canvas.click());

  expect(held.jumping).toEqual(released.jumping);
  expect(held.frames).not.toEqual(released.frames);
  expect(recovered).toEqual(released);
  expect(await page.pageErrors()).toEqual([]);
});
