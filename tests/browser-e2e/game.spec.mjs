import { expect, test } from 'playwright/test';
import { confirmLastRow, PlayedPage, shownFrames } from './page.mjs';
import { playInNode } from './node-game.mjs';

const SECOND = 1000;

/** The loaded page, a quarter second on: the game opens on its menu. */
async function openMenu(page) {
  const played = await PlayedPage.open(page);

  await page.clock.runFor(0.25 * SECOND);
  await played.see('menu');

  return played;
}

test('the score table waits for a key and keeps the selected menu options', async ({ page }) => {
  const played = await openMenu(page);

  await played.press('ArrowDown');
  await page.clock.runFor(250);
  await played.press('ArrowRight');
  await page.clock.runFor(250);
  const menu = await played.see('the next stage');

  for (const key of ['ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter']) {
    await played.press(key);
  }

  await page.clock.runFor(250);
  expect(await played.see('high scores')).not.toEqual(menu);
  const shown = await shownFrames(page);

  await page.clock.runFor(10 * SECOND);
  expect(await shownFrames(page)).toBe(shown);
  await played.press('KeyX');
  await page.clock.runFor(250);
  await played.see('back to menu');

  for (let row = 0; row < 4; row++) {
    await played.press('ArrowUp');
  }

  await page.clock.runFor(250);
  expect(await played.see('the stage chosen before')).toEqual(menu);
  await played.expectSameInNode();
});

test('the demo starts after nine seconds on the menu', async ({ page }) => {
  const played = await openMenu(page);
  const menu = await shownFrames(page);

  // The menu has been visible for a quarter second.
  await page.clock.runFor(8_700);
  expect(await shownFrames(page)).toBe(menu);

  await page.clock.runFor(200);
  expect(await shownFrames(page)).toBeGreaterThan(menu);

  await page.keyboard.down('Enter');
  await page.clock.runFor(400);
  expect(await played.see('menu after holding Enter during the demo')).toEqual(
    played.seen[0].frame,
  );
  const returned = await shownFrames(page);

  await page.keyboard.up('Enter');
  await page.clock.runFor(500);
  expect(await shownFrames(page)).toBe(returned);
});

test('a fresh press leaves either half of the demo score display and the menu takes the next key', async ({
  page,
}) => {
  // It sits through two whole demos.
  test.slow();

  const played = await openMenu(page);
  const menu = played.seen.at(-1).frame;

  for (const [delay, key] of [
    [1000, 'Enter'],
    [5000, 'a'],
  ]) {
    // Nine idle seconds, then a demo of twenty-five.
    await page.clock.runFor(34_000 + delay);
    const scores = await played.see('automatic scores');

    expect(scores).not.toEqual(menu);
    await page.clock.runFor(200);
    expect(await played.see('table is still visible')).toEqual(scores);
    await page.keyboard.press(key);
    await page.clock.runFor(250);
    expect(await played.see('menu after automatic scores')).toEqual(menu);
  }

  await page.mouse.click(1, 1);
  await page.keyboard.press('ArrowDown');
  await page.clock.runFor(200);
  await expect(played.canvas).toBeFocused();
  expect(await played.see('next row after clicking outside the canvas')).not.toEqual(menu);
});

test('the menu and stage card stay on Canvas without repeated writes', async ({ page }) => {
  const played = await openMenu(page);
  const menu = await shownFrames(page);

  await page.clock.runFor(1000);
  expect(await shownFrames(page)).toBe(menu);

  await played.press('ArrowDown');
  await page.clock.runFor(400);
  expect(await shownFrames(page)).toBe(menu + 1);

  await played.press('ArrowUp');
  await page.clock.runFor(400);
  expect(await shownFrames(page)).toBe(menu + 2);

  await played.press('Enter');
  await page.clock.runFor(1000);
  expect(await shownFrames(page)).toBe(menu + 3);

  await page.clock.runFor(1000);
  expect(await shownFrames(page)).toBeGreaterThan(menu + 3);
});

test('the first street: menu, walk, attack, score, quit back to the menu', async ({ page }) => {
  // It plays a stretch of the street in real pictures, which a busy machine draws slowly.
  test.slow();

  const played = await openMenu(page);

  await played.press('Enter');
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

  await page.keyboard.press('Escape');
  await page.clock.runFor(200);
  await confirmLastRow(page);
  await page.clock.runFor(500);
  await expect(played.canvas).toBeFocused();
  await expect(page.getByRole('status')).toBeHidden();
  expect(await played.see('menu after leaving')).toEqual(played.seen[0].frame);
  expect(await page.pageErrors()).toEqual([]);
});

test('Control attacks with an arrow held, like Enter', async ({ page }) => {
  const played = await openMenu(page);

  await played.press('Enter');
  await page.clock.runFor(5.5 * SECOND);
  await played.down('ArrowRight');
  await page.clock.runFor(900);
  const walking = await played.see('walking');

  await played.down('ControlLeft');
  await page.clock.runFor(400);
  expect(await played.see('attack with Control')).not.toEqual(walking);
  await played.up('ControlLeft');
  await played.up('ArrowRight');
  await page.clock.runFor(500);
  await played.see('controls released');

  const { session } = await played.expectSameInNode();

  expect(session.active.score, 'the strike scores').toBeGreaterThan(0);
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

    await played.press('ArrowDown');
    await page.clock.runFor(350);

    for (let selection = 1; selection < level; selection++) {
      await played.press('ArrowRight');
      await page.clock.runFor(350);
    }

    await played.see('menu, stage selected');
    await played.press('ArrowUp');
    await page.clock.runFor(350);
    await played.press('Enter');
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
