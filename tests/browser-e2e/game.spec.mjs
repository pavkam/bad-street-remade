import { expect, test } from 'playwright/test';
import { readFileSync } from 'node:fs';
import { FROZEN_CARD_EXTRA_FRAMES, openGame, readFrame } from './page.mjs';
import { replaySelectedStreet } from './selected-streets.mjs';

const baseline = JSON.parse(readFileSync(new URL('./baseline.json', import.meta.url), 'utf8'));
const walkMilliseconds = 900;
const attackMilliseconds = 400;
const frozenCardMilliseconds = Math.ceil((FROZEN_CARD_EXTRA_FRAMES * 1000) / 18);

async function expectFrame(canvas, checkpoint, sha256, width = 320) {
  expect(await readFrame(canvas), checkpoint).toEqual({ width, height: 200, sha256 });
}

async function enterFirstStage(page, profile) {
  const canvas = await openGame(page, profile);
  const frames = baseline[profile];

  await expectFrame(canvas, 'Monochrome publisher splash', baseline.splash, 640);
  await page.clock.runFor(3250);
  await expectFrame(canvas, 'Title artwork', frames.title);
  await page.clock.runFor(3250);
  await expectFrame(canvas, 'One-player menu', frames.menu);
  await page.keyboard.press('Digit2');
  await page.clock.runFor(300);
  await expectFrame(canvas, 'Two-player menu', frames.twoPlayers);
  await page.keyboard.press('Digit2');
  await page.clock.runFor(300);
  await expectFrame(canvas, 'One-player selection restored', frames.menu);
  await page.clock.runFor(frozenCardMilliseconds);
  await page.keyboard.press('Digit4');
  await page.clock.runFor(500);
  await expectFrame(canvas, 'Stage 1 announcement', frames.stageIntro);
  await page.clock.runFor(5500 - frozenCardMilliseconds);
  await expectFrame(canvas, 'Stage 1 street and first opponent', frames.street);

  return canvas;
}

for (const profile of ['cga', 'ega']) {
  test.describe(profile.toUpperCase(), () => {
    const frames = baseline[profile];

    test('walk, attack, score 225, quit and restart', async ({ page }) => {
      const canvas = await enterFirstStage(page, profile);

      await page.keyboard.down('ArrowRight');
      await page.clock.runFor(walkMilliseconds);
      await expectFrame(canvas, 'Walk toward the opponent', frames.walking);
      await page.keyboard.down('Enter');
      await page.clock.runFor(attackMilliseconds);
      await expectFrame(canvas, 'Forward attack', frames.attack);
      await page.keyboard.up('Enter');
      await page.keyboard.up('ArrowRight');
      await page.clock.runFor(500);
      await expectFrame(
        canvas,
        'Controls released, opponent knocked back, score 225',
        frames.released,
      );
      await page.keyboard.press('Control+x');
      await page.clock.runFor(500);
      const restart = page.getByRole('button', { name: 'Restart' });

      await expect(page.locator('#status')).toHaveText('Game ended');
      await expect(restart).toBeEnabled();
      await expect(page.getByRole('combobox', { name: 'Graphics mode' })).toBeEnabled();
      await restart.click();
      await expect(canvas).toBeFocused();
      await expectFrame(canvas, 'Restarted publisher splash', baseline.splash, 640);
      expect(await page.pageErrors()).toEqual([]);
    });

    test('withholding Right changes the walking frame at the same tick', async ({ page }) => {
      const canvas = await enterFirstStage(page, profile);

      await page.clock.runFor(walkMilliseconds);
      expect((await readFrame(canvas)).sha256).not.toBe(frames.walking);
    });

    test('continuing to walk without Enter changes the attack frame at the same tick', async ({
      page,
    }) => {
      const canvas = await enterFirstStage(page, profile);

      await page.keyboard.down('ArrowRight');
      await page.clock.runFor(walkMilliseconds);
      await expectFrame(canvas, 'Matching path before attack', frames.walking);
      await page.clock.runFor(attackMilliseconds);
      expect((await readFrame(canvas)).sha256).not.toBe(frames.attack);
    });
  });
}

const selections = JSON.parse(readFileSync(new URL('./selected-streets.json', import.meta.url)));
const playerHead = {
  2: { street: 134, walking: 95 },
  3: { street: 139, walking: 161, attack: 185 },
};

async function colorAt(canvas, x, y) {
  return canvas.evaluate(
    (element, point) => {
      const pixel = element.getContext('2d').getImageData(point.x, point.y, 1, 1).data;

      return Array.from(pixel.slice(0, 3));
    },
    { x, y },
  );
}

for (const level of [2, 3]) {
  for (const profile of ['cga', 'ega']) {
    const direction = level === 2 ? 'left' : 'right';

    test(`${profile} selects stage ${level} in the menu, walks ${direction} and attacks`, async ({
      page,
    }) => {
      const expected = selections.records[`${level}-${profile}`];

      await replaySelectedStreet(page, profile, level, async (phase, canvas) => {
        const where = `Stage ${level} ${profile} ${phase}`;

        await expectFrame(canvas, where, expected[phase]);

        if (phase === 'street') {
          const color =
            profile === 'cga' ? [0, 170, 170] : level === 2 ? [170, 170, 170] : [0, 170, 0];

          expect(await colorAt(canvas, 4, 116), `${where} brick wall or park fence`).toEqual(color);
        }

        const x = playerHead[level][phase];

        if (x !== undefined) {
          const color =
            profile === 'ega'
              ? [255, 255, 85]
              : level === 2 && phase === 'street'
                ? [0, 170, 170]
                : [170, 170, 170];

          expect(await colorAt(canvas, x, 100), `${where} player head at (${x},100)`).toEqual(
            color,
          );
        }
      });
      expect(await page.pageErrors()).toEqual([]);
    });
  }
}
