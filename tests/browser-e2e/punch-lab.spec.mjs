import { expect, test } from 'playwright/test';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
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

test('Sound Check borrows the theme, releases a held note and exports a playable score', async ({
  page,
}) => {
  const original = JSON.parse(
    readFileSync(new URL('../../src/sounds/effects/granny-projectile.json', import.meta.url)),
  );

  await openLab(page);
  const check = page.getByRole('button', { name: 'Sound check' });
  const dialog = page.getByRole('dialog');
  const trigger = page.locator('#trigger');
  const playing = page.locator('#playing');
  const choice = page.locator('#effect');
  const wave = page.getByLabel('Part 1');
  const level = page.locator('#level');

  await check.click();
  await expect(dialog).toBeVisible();
  await expect(trigger).toBeDisabled();
  await expect(choice.locator('option')).toHaveCount(38);
  await page.getByRole('button', { name: 'Play theme' }).click();
  await expect(page.locator('#theme')).toHaveText('Stop');
  await page.clock.runFor(1800);
  await expect(playing).toHaveText('Street theme');
  await choice.selectOption('granny-projectile');
  await wave.selectOption('sine');
  await level.fill('-3.5');
  await trigger.click();
  await expect(playing).toHaveText('Granny projectile');
  await page.clock.runFor(2000);
  await expect(playing).toHaveText('Street theme');
  await page.locator('#impact').click();
  await page.clock.runFor(1100);
  await expect(playing).toHaveText('Street theme');
  await choice.selectOption('held-strike');
  await trigger.click();
  await page.clock.runFor(5000);
  await expect(playing).toHaveText('Held strike');
  await expect(trigger).toHaveText('Release');
  await trigger.click();
  await page.clock.runFor(100);
  await expect(playing).toHaveText('Street theme');
  await choice.selectOption('low-hit');
  // A percussive sound has a level but no waveforms to pick here.
  await expect(wave).toHaveCount(0);
  await expect(level).toHaveValue('0');
  await trigger.click();
  await expect(playing).toHaveText('Low hit');
  await page.clock.runFor(400);
  await expect(playing).toHaveText('Street theme');
  await choice.selectOption('granny-projectile');
  await expect(wave).toHaveValue('sine');
  await expect(level).toHaveValue('-3.5');
  const saving = page.waitForEvent('download');

  await page.getByRole('button', { name: 'Save JSON' }).click();
  const file = await saving;
  const saved = JSON.parse(readFileSync(await file.path()));

  expect(file.suggestedFilename()).toBe('granny-projectile.json');
  expect(saved).toEqual({
    ...original,
    gainDb: -3.5,
    parts: [{ ...original.parts[0], wave: 'sine' }, ...original.parts.slice(1)],
  });
  await page.getByRole('button', { name: 'Reset effect' }).click();
  await expect(wave).toHaveValue(original.parts[0].wave);
  await expect(level).toHaveValue(String(original.gainDb));
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(playing).toHaveText('Ready');
  await page.locator('#start').click();
  await expect(check).toBeHidden();
  await expect(page.locator('#game')).toBeFocused();
});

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

test("Control and F1 on the game's page open the lab, with every fighter and move of the game", async ({
  page,
}) => {
  await page.goto(new URL('index.html', process.env.BADSTR_URL).href);
  await page.locator('#game').focus();
  await page.keyboard.press('Control+F1');
  await expect(page).toHaveURL(/dist\/punch-lab\.html$/);

  for (const name of ['Businessman', 'Pimp', 'Street girl', 'Old man', 'Cat lady', 'Cat']) {
    const option = page.locator('#opponent option', { hasText: new RegExp(`^${name}$`) });

    await expect(option, name).toHaveCount(1);
  }
});

test("Control and the key left of 1 also open the lab from the game's page", async ({ page }) => {
  await page.goto(new URL('index.html', process.env.BADSTR_URL).href);
  await page.locator('#game').focus();
  await page.keyboard.press('Control+Backquote');
  await expect(page).toHaveURL(/dist\/punch-lab\.html$/);
});

test("#lab on the game's address opens the lab", async ({ page }) => {
  await page.goto(new URL('index.html#lab', process.env.BADSTR_URL).href);
  await expect(page).toHaveURL(/dist\/punch-lab\.html$/);
});

/** The game's page, settled: no lab in its address and the game still on its canvas. */
async function expectTheGameToStay(page) {
  await expect(page).toHaveURL(/\/index\.html$/);
  await expect(page.locator('#game')).toBeFocused();
  await page.waitForTimeout(500);
  await expect(page).toHaveURL(/\/index\.html$/);
  await expect(page.locator('#opponent')).toHaveCount(0);
}

test('the lab leads back to the game by its link, and the game stays', async ({ page }) => {
  await page.goto(new URL('index.html', process.env.BADSTR_URL).href);
  const entries = await page.evaluate(() => globalThis.history.length);

  await page.locator('#game').focus();
  await page.keyboard.press('Control+Backquote');
  await expect(page).toHaveURL(/dist\/punch-lab\.html$/);
  await page.getByRole('link', { name: 'Back to the game' }).click();
  await expectTheGameToStay(page);
  // Neither way left a page behind, so Back cannot return to the lab.
  expect(await page.evaluate(() => globalThis.history.length)).toBe(entries);
});

test('the keys that open the lab also leave it', async ({ page }) => {
  await page.goto(new URL('index.html', process.env.BADSTR_URL).href);
  await page.locator('#game').focus();
  await page.keyboard.press('Control+F1');
  await expect(page).toHaveURL(/dist\/punch-lab\.html$/);
  await expect(page.getByRole('button', { name: 'Start lab' })).toBeEnabled();
  await page.keyboard.press('Control+F1');
  await expectTheGameToStay(page);
});

test('a lab opened by #lab does not come back once it is left', async ({ page }) => {
  await page.goto(new URL('index.html#lab', process.env.BADSTR_URL).href);
  await expect(page).toHaveURL(/dist\/punch-lab\.html$/);
  await page.getByRole('link', { name: 'Back to the game' }).click();
  await expectTheGameToStay(page);
  await page.goBack().catch(() => undefined);
  await expect(page).not.toHaveURL(/punch-lab|#lab/);
});

test('#lab added to the address of the open game opens the lab', async ({ page }) => {
  await page.goto(new URL('index.html', process.env.BADSTR_URL).href);
  await page.evaluate(() => {
    globalThis.location.hash = '#lab';
  });
  await expect(page).toHaveURL(/dist\/punch-lab\.html$/);
});
