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

const volunteer = (page, name) =>
  page.locator('#volunteers').getByRole('button', { name, exact: true });

/** Whether anything at all is painted on a canvas. */
const isPainted = (canvas) =>
  canvas.evaluate((element) => {
    const { width, height } = element;

    if (width === 0 || height === 0) {
      return false;
    }

    const { data } = element.getContext('2d').getImageData(0, 0, width, height);

    return data.some((value) => value !== 0);
  });

const room = (page, name) =>
  page.getByRole('navigation').getByRole('button', { name, exact: true });

/** Take a choice from one of the lab's own lists. */
async function pickFrom(page, name, choice) {
  await page.getByRole('button', { name: new RegExp(`^${name}: `) }).click();
  await page.getByRole('listbox', { name }).getByRole('option', { name: choice }).click();
}

/** Note every recording that starts: how long it is, whether it goes round, and how loud its peak is. */
const listenIn = (page) =>
  page.addInitScript(() => {
    globalThis.started = [];
    const { start } = globalThis.AudioBufferSourceNode.prototype;

    globalThis.AudioBufferSourceNode.prototype.start = function (...rest) {
      const samples = this.buffer.getChannelData(0);

      globalThis.started.push({
        length: samples.length,
        loop: this.loop,
        peak: samples.reduce((most, value) => Math.max(most, Math.abs(value)), 0),
      });

      return start.apply(this, rest);
    };
  });

const started = (page) => page.evaluate(() => globalThis.started);

test('Sounds plays each sound with the attack that makes it, over the theme if asked', async ({
  page,
}) => {
  await listenIn(page);
  await page.goto(new URL('dist/punch-lab.html', process.env.BADSTR_URL).href);
  await room(page, 'Sounds').click();
  const view = page.locator('#view-sounds');
  const list = page.locator('#sound-list button');
  const caption = view.locator('.caption');
  const play = view.locator('.play');

  // It opens on the brawler's own sounds, and plays the first moment at once.
  await expect(caption).toHaveText('The player punches.');
  await expect.poll(() => isPainted(view.locator('.film-screen'))).toBe(true);
  await expect.poll(async () => (await started(page)).length).toBe(1);
  await expect(play).toHaveText('Play');

  // Whoever is picked shows what he is heard doing, and nothing that others do.
  await view.getByRole('button', { name: 'Thug', exact: true }).click();
  await expect(list).toContainText([
    /^Knife thrust/,
    /^Overhead slash/,
    /^Cross slash/,
    /^Player hurt/,
  ]);
  await list.filter({ hasText: 'Overhead slash' }).click();
  await expect(caption).toHaveText('Overhead slash.');
  await list.filter({ hasText: 'Cross slash' }).click();
  await expect(caption).toHaveText('Cross slash.');
  await expect.poll(() => view.locator('.ticks i').count()).toBeGreaterThan(0);

  // Only the picked sound is heard, and a lamp says when. The others in the scene are struck out.
  await view.getByRole('button', { name: 'Gorilla', exact: true }).click();
  await list.filter({ hasText: 'Gorilla swing' }).click();
  await expect(caption).toHaveText('The gorilla swings his arms.');
  const lamps = view.locator('.heard span');
  const swing = lamps.filter({ hasText: 'Gorilla swing' });

  await expect(lamps.filter({ hasText: 'Player hurt' })).toHaveClass(/muted/);
  await expect(swing).not.toHaveClass(/muted/);
  await expect(swing).toHaveClass(/lit/);
  await expect(play).toHaveText('Play', { timeout: 10_000 });
  const swings = await view.locator('.ticks i:not(.muted)').count();
  const all = await view.locator('.ticks i').count();
  const plays = async () => {
    const before = (await started(page)).length;

    await play.click();
    await expect(play).toHaveText('Pause');
    await expect(play).toHaveText('Play', { timeout: 10_000 });

    return (await started(page)).length - before;
  };

  expect(all).toBeGreaterThan(swings);
  expect(await plays()).toBe(swings);
  await view.getByRole('button', { name: 'Only this sound' }).click();
  await expect(view.locator('.heard .muted')).toHaveCount(0);
  await expect(play).toHaveText('Play', { timeout: 10_000 });
  expect(await plays()).toBe(all);

  // A held sound rings until it is let go.
  await view.getByRole('button', { name: 'Brawler', exact: true }).click();
  await list.filter({ hasText: 'Fight cloud' }).first().click();
  const alone = page.locator('#trigger');

  await alone.click();
  await expect(alone).toHaveText('Let go');
  await expect.poll(async () => (await started(page)).at(-1).loop).toBe(true);
  await alone.click();
  await expect(alone).toHaveText('Hear it');

  const theme = page.locator('#theme');

  await theme.click();
  await expect(theme).toHaveAttribute('aria-pressed', 'true');
  // Leaving the room ends the music. Escape leaves it for the ring.
  await page.keyboard.press('Escape');
  await expect(view).toBeHidden();
  await expect(page.locator('#game')).toBeVisible();
  await expect(theme).toHaveAttribute('aria-pressed', 'false');
  expect(await page.pageErrors()).toEqual([]);
});

test('a changed sound plays in its moment, is saved as a score and can be put back', async ({
  page,
}) => {
  const original = JSON.parse(
    readFileSync(new URL('../../src/sounds/effects/purse-throw.json', import.meta.url)),
  );

  await listenIn(page);
  await page.goto(new URL('dist/punch-lab.html#sound', process.env.BADSTR_URL).href);
  const view = page.locator('#view-sounds');
  const list = page.locator('#sound-list button');
  const wave = page.getByRole('button', { name: /^Part 1: / });
  const level = page.locator('#level');
  const reset = page.locator('#reset-sound');
  const alone = page.locator('#trigger');
  const last = async () => (await started(page)).at(-1)?.peak ?? 0;

  await expect(view).toBeVisible();
  await view.getByRole('button', { name: 'Granny', exact: true }).click();
  await list.filter({ hasText: 'Purse throw' }).click();
  await expect(view.locator('.caption')).toHaveText('The granny throws her purse.');
  await view.getByRole('button', { name: 'Pause' }).click();
  await expect(reset).toBeDisabled();
  await alone.click();
  await expect.poll(last).toBeGreaterThan(0);
  const loud = await last();

  await pickFrom(page, 'Part 1', 'Sine');
  await level.fill('-9.5');
  await expect(reset).toBeEnabled();
  await alone.click();
  await expect.poll(last).toBeLessThan(loud);
  // The change is kept while another sound is looked at.
  await view.getByRole('button', { name: 'Brawler', exact: true }).click();
  await list.filter({ hasText: 'Heavy punch' }).first().click();
  // A percussive sound has a level but no waveforms to pick here.
  await expect(wave).toHaveCount(0);
  await expect(level).toHaveValue('0');
  await view.getByRole('button', { name: 'Granny', exact: true }).click();
  await list.filter({ hasText: 'Purse throw' }).click();
  await expect(wave).toHaveText('Sine');
  await expect(level).toHaveValue('-9.5');
  const saving = page.waitForEvent('download');

  await page.getByRole('button', { name: 'Save JSON' }).click();
  const file = await saving;

  expect(file.suggestedFilename()).toBe('purse-throw.json');
  expect(JSON.parse(readFileSync(await file.path()))).toEqual({
    ...original,
    gainDb: -9.5,
    parts: [{ ...original.parts[0], wave: 'sine' }, ...original.parts.slice(1)],
  });
  await reset.click();
  await expect(wave).toHaveText(new RegExp(`^${original.parts[0].wave}$`, 'i'));
  await expect(level).toHaveValue(String(original.gainDb));
  expect(await page.pageErrors()).toEqual([]);
});

test('Punch Lab admits a volunteer, changes an attack and restarts on a clean screen', async ({
  page,
}) => {
  const errors = [];

  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  await openLab(page);
  const start = page.locator('#start');
  const left = page.locator('#from-left');
  const right = page.locator('#from-right');
  const canvas = page.locator('#game');
  const feedback = page.locator('#feedback');
  const up = page.locator('#up');

  await expect(right).toBeDisabled();
  await start.click();
  await volunteer(page, 'Gorilla').click();
  await expect(volunteer(page, 'Gorilla')).toHaveAttribute('aria-pressed', 'true');
  // The arrows play the game again at once, whatever was clicked.
  await expect(canvas).toBeFocused();
  await expect(left).toBeDisabled();
  await right.click();
  await expect(canvas).toBeFocused();
  await page.clock.runFor(5100);
  await expect(feedback).toHaveText('Gorilla entered from the right.');
  const before = await readFrame(canvas);

  await expect(up).toContainText('Punch combo');
  await up.click();
  await page.locator('#choices').getByRole('button', { name: 'Spin kick' }).click();
  await expect(up).toContainText('Spin kick');
  await expect(canvas).toBeFocused();
  await page.keyboard.down('ArrowUp');
  await page.keyboard.down('Enter');
  await page.clock.runFor(400);
  await page.keyboard.up('Enter');
  await page.keyboard.up('ArrowUp');
  expect((await readFrame(canvas)).sha256).not.toEqual(before.sha256);

  await page.locator('#end').click();
  await page.clock.runFor(350);
  await expect(right).toBeDisabled();
  await expect(start).toHaveText('Restart');
  await start.click();
  await expect(up).toContainText('Spin kick');
  await volunteer(page, 'Thug').click();
  await left.click();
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
    await expect(volunteer(page, name), name).toHaveCount(1);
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
  await expect(page.locator('#volunteers')).toHaveCount(0);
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

test('every fighter and move is chosen by a picture, and nobody is missing', async ({ page }) => {
  await page.goto(new URL('dist/punch-lab.html', process.env.BADSTR_URL).href);
  const tiles = page.locator('#volunteers .tile');

  await expect(tiles).toHaveCount(16);

  for (const tile of await tiles.all()) {
    await expect.poll(() => isPainted(tile.locator('canvas'))).toBe(true);
  }

  await page.locator('#forward').click();
  const choices = page.locator('#choices .tile');

  await expect(choices).toHaveCount(15);

  for (const choice of await choices.all()) {
    await expect.poll(() => isPainted(choice.locator('canvas'))).toBe(true);
  }

  await choices.filter({ hasText: 'Uppercut' }).click();
  await expect(page.locator('#forward')).toContainText('Uppercut');
  // The moves of a street come together. There are three to choose, and Down is always the grab.
  await pickFrom(page, 'Moves of', 'Stage 6, Bank Row');
  await expect(page.locator('#up')).toContainText('Uppercut');
  await expect(page.locator('#forward')).toContainText('Slap');
  await expect(page.locator('.slots .tile')).toHaveCount(4);
  expect(await page.pageErrors()).toEqual([]);
});

test('Animations plays a fighter, a move on him and his drawings, and stops at one picture', async ({
  page,
}) => {
  await page.goto(new URL('dist/punch-lab.html', process.env.BADSTR_URL).href);
  await room(page, 'Animations').click();
  const view = page.locator('#view-animations');
  const screen = view.locator('.film-screen');
  const position = view.getByLabel('Position');
  const caption = view.locator('.caption');

  await expect(caption).toHaveText('Thug meets a brawler who stands and waits.');
  await expect.poll(() => isPainted(screen)).toBe(true);
  await view.getByRole('button', { name: 'Gorilla' }).click();
  await view.getByRole('button', { name: 'Slap' }).click();
  await expect(caption).toHaveText('Slap on Gorilla: it lands.');
  await view.getByRole('button', { name: 'Pause' }).click();
  const at = Number(await position.inputValue());

  await view.getByRole('button', { name: 'One picture on' }).click();
  const next = Number(await position.inputValue());

  expect(next === at + 1 || next === 0).toBe(true);
  await view.getByRole('button', { name: 'All drawings' }).click();
  await expect(page.locator('#film-drawings figure')).toHaveCount(19);
  await expect(screen).toBeHidden();
  // The next fighter shows the same thing.
  await view.getByRole('button', { name: 'Bomb drop' }).click();
  await expect(page.locator('#film-count')).toHaveText('6 drawings of Bomb drop.');
  // The list of speeds works with the keys, and Escape shuts the list and not the room.
  const speed = view.getByRole('button', { name: /^Speed: / });

  await view.getByRole('button', { name: 'Gorilla' }).click();
  await view.getByRole('button', { name: 'On the street' }).click();
  await speed.press('ArrowDown');
  await expect(page.getByRole('option', { name: 'Full speed' })).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(speed).toHaveText('Half');
  await speed.press('Enter');
  await expect(page.getByRole('option', { name: 'Half' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('listbox')).toBeHidden();
  await expect(speed).toBeFocused();
  await expect(view).toBeVisible();
  expect(await page.pageErrors()).toEqual([]);
});

const godMode = (page) => page.evaluate(() => globalThis.badStreet?.godMode);

test('Streets opens the game in god mode on the street that was picked', async ({ page }) => {
  await page.goto(new URL('dist/punch-lab.html', process.env.BADSTR_URL).href);
  await room(page, 'Streets').click();
  await expect(page.locator('.stop')).toHaveCount(14);
  await page.getByRole('link', { name: '9. Street Seven' }).click();
  await expect(page).toHaveURL(/index\.html#god-9$/);
  await expect(page.locator('#game')).toBeFocused();
  expect(await godMode(page)).toBe(true);
});

test('Control, Shift and F1 open the lab from the menu and switch god mode during a street', async ({
  page,
}) => {
  await page.goto(new URL('index.html', process.env.BADSTR_URL).href);
  await expect(page.locator('#game')).toBeFocused();
  const inPlay = () => page.evaluate(() => globalThis.badStreet.inPlay);

  expect(await inPlay()).toBe(false);
  // The menu has to be up before it takes a key.
  await expect
    .poll(async () => {
      await page.keyboard.press('Enter');

      return inPlay();
    })
    .toBe(true);
  expect(await godMode(page)).toBe(false);
  await page.keyboard.press('Control+Shift+F1');
  expect(await godMode(page)).toBe(true);
  await expect(page).toHaveURL(/index\.html#god$/);
  await page.keyboard.press('Control+Shift+Backquote');
  expect(await godMode(page)).toBe(false);
  await expect(page).toHaveURL(/index\.html$/);
  await page.keyboard.press('Control+Shift+F1');

  // Loading the page again stays in god mode. On the menu the same keys lead to the lab and back.
  await page.reload();
  await expect(page.locator('#game')).toBeFocused();
  expect(await godMode(page)).toBe(true);
  await page.keyboard.press('Control+Shift+F1');
  await expect(page).toHaveURL(/punch-lab\.html#god$/);
  await expect(page.getByRole('button', { name: 'Start lab' })).toBeEnabled();
  await page.keyboard.press('Control+Shift+F1');
  await expect(page).toHaveURL(/index\.html#god$/);
  await expect(page.locator('#game')).toBeFocused();
  expect(await godMode(page)).toBe(true);
  expect(await page.pageErrors()).toEqual([]);
});

test('the name of a sound never runs into its level, however wide the window is', async ({
  page,
}) => {
  await page.goto(new URL('dist/punch-lab.html#sound', process.env.BADSTR_URL).href);
  const list = page.locator('#sound-list button');
  const name = page.locator('#sound-name');

  // The longest single words.
  for (const [who, sound] of [
    ['Granny', 'Purse throw'],
    ['Biker', 'Motorcycle engine'],
    ['Brawler', 'Knee drive'],
  ]) {
    await page.locator('#sound-cast').getByRole('button', { name: who, exact: true }).click();
    // The knee drive's own sound, not the grab that begins it.
    await list
      .filter({ hasText: new RegExp(`${sound}(the |$)`) })
      .first()
      .click();
    await expect(name).toHaveText(sound);

    for (const width of [390, 1010, 1160, 1280, 1440]) {
      await page.setViewportSize({ width, height: 800 });

      const a = await name.boundingBox();
      const b = await page.locator('.mixer .level').boundingBox();
      const spills = await name.evaluate((title) => title.scrollWidth > title.clientWidth);

      expect(spills, `${sound}, ${width} wide`).toBe(false);
      expect(
        a.x + a.width <= b.x || a.y + a.height <= b.y || b.y + b.height <= a.y,
        `${sound}, ${width} wide`,
      ).toBe(true);
    }
  }
});

test("the lab's god mode is a switch that the pointer and the keyboard both work", async ({
  page,
}) => {
  await page.goto(new URL('dist/punch-lab.html', process.env.BADSTR_URL).href);
  const god = page.getByRole('switch', { name: /God mode/ });
  const picture = () => page.locator('#god-badge').evaluate((badge) => badge.toDataURL());

  await expect(god).toBeEnabled();
  await expect(god).toBeChecked();
  await expect(god).toContainText('Lives never run out');
  const saint = await picture();

  await god.click();
  await expect(god).not.toBeChecked();
  await expect(god).toContainText('Mortal, like everyone');
  expect(await picture()).not.toBe(saint);
  await god.press('Enter');
  await expect(god).toBeChecked();
  expect(await picture()).toBe(saint);
  expect(await page.pageErrors()).toEqual([]);
});
