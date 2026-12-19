import { expect, test } from 'playwright/test';
import { PlayedPage, shownFrames } from './page.mjs';
import { playInNode } from './node-game.mjs';

const SECOND = 1000;

/** From Play to the menu, through the splash and the title. */
async function openMenu(page) {
  const played = await PlayedPage.open(page);

  expect(await played.see('brick wall splash')).toMatchObject({ width: 320, height: 200 });
  await page.clock.runFor(3.25 * SECOND);
  await played.see('title');
  await page.clock.runFor(3.25 * SECOND);
  await played.see('menu');

  return played;
}

test('the score table waits for Back and keeps the selected menu options', async ({ page }) => {
  const played = await openMenu(page);

  await played.press('Digit1');
  await page.clock.runFor(250);
  await played.press('Digit2');
  await page.clock.runFor(250);
  const menu = await played.see('two players on the next stage');

  await played.press('Digit4');
  await page.clock.runFor(250);
  expect(await played.see('high scores')).not.toEqual(menu);
  const shown = await shownFrames(page);

  await page.clock.runFor(10 * SECOND);
  expect(await shownFrames(page)).toBe(shown);
  await played.press('Digit1');
  await page.clock.runFor(250);
  expect(await played.see('back to menu')).toEqual(menu);
  await played.expectSameInNode();
});

test('the demo starts after nine seconds on the menu', async ({ page }) => {
  await openMenu(page);
  const menu = await shownFrames(page);

  // The two opening pictures took six seconds. The menu has been visible for half a second.
  await page.clock.runFor(8_499);
  expect(await shownFrames(page)).toBe(menu);

  await page.clock.runFor(150);
  expect(await shownFrames(page)).toBeGreaterThan(menu);
});

test('the menu and stage card stay on Canvas without repeated writes', async ({ page }) => {
  const played = await openMenu(page);
  const menu = await shownFrames(page);

  await page.clock.runFor(1000);
  expect(await shownFrames(page)).toBe(menu);

  await played.press('Digit2');
  await page.clock.runFor(400);
  expect(await shownFrames(page)).toBe(menu + 1);

  await played.press('Digit3');
  await page.clock.runFor(1000);
  expect(await shownFrames(page)).toBe(menu + 2);

  await page.clock.runFor(1000);
  expect(await shownFrames(page)).toBeGreaterThan(menu + 2);
});

test('the first street: menu, walk, attack, score, quit and restart', async ({ page }) => {
  const played = await openMenu(page);

  await played.press('Digit2');
  await page.clock.runFor(300);
  const twoPlayers = await played.see('menu, two players');

  await played.press('Digit2');
  await page.clock.runFor(300);
  expect(await played.see('menu, one player again')).not.toEqual(twoPlayers);
  await played.press('Digit3');
  await page.clock.runFor(500);
  await played.see('stage card');
  await page.clock.runFor(5 * SECOND);
  await played.see('street');
  await played.down('ArrowRight');
  await page.clock.runFor(900);
  const walking = await played.see('walking');

  await played.down('Enter');
  await page.clock.runFor(400);
  const attack = await played.see('attack');

  await played.up('Enter');
  await played.up('ArrowRight');
  await page.clock.runFor(500);
  await played.see('controls released');

  const { session } = await played.expectSameInNode();

  expect(Object.keys(played.refreshTimes).length).toBeGreaterThan(0);
  expect(session.active.score, 'the strike scores').toBeGreaterThan(0);

  // Without the arrow key, and without Enter, the same moments look different.
  const count = played.seen.find(({ name }) => name === 'attack').count;
  const walkingCount = played.seen.find(({ name }) => name === 'walking').count;
  const without = async (code) => {
    const keys = played.keys.filter((key) => key.code !== code);

    return (await playInNode(keys, count, attack, played.refreshTimes)).pictures;
  };

  expect((await without('ArrowRight'))[walkingCount - 1]).not.toEqual(walking);
  expect((await without('Enter'))[count - 1]).not.toEqual(attack);

  await page.keyboard.press('Control+x');
  await page.clock.runFor(500);
  const restart = page.getByRole('button', { name: 'Restart' });

  await expect(page.locator('#status')).toHaveText('Game ended');
  await expect(restart).toBeEnabled();
  await restart.click();
  await expect(played.canvas).toBeFocused();
  expect(await played.see('splash after Restart')).toEqual(played.seen[0].frame);
  expect(await page.pageErrors()).toEqual([]);
});

for (const [level, direction] of [
  [2, 'ArrowLeft'],
  [3, 'ArrowRight'],
]) {
  test(`selects stage ${level} in the menu, walks with ${direction} and attacks`, async ({
    page,
  }) => {
    const played = await openMenu(page);

    for (let selection = 1; selection < level; selection++) {
      await played.press('Digit1');
      await page.clock.runFor(350);
    }

    await played.see('menu, stage selected');
    await played.press('Digit3');
    await page.clock.runFor(500);
    await played.see('stage card');
    await page.clock.runFor(5.5 * SECOND);
    await played.see('street');
    await played.down(direction);
    await page.clock.runFor(900);
    await played.see('walking');
    await played.down('Enter');
    await page.clock.runFor(400);
    await played.see('attack');
    await played.up('Enter');
    await played.up(direction);
    await page.clock.runFor(500);
    await played.see('controls released');

    const { session } = await played.expectSameInNode();

    expect(session.active.streetIndex).toBe(level - 1);
    expect(await page.pageErrors()).toEqual([]);
  });
}
