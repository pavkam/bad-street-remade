import { expect, test } from 'playwright/test';
import { readFileSync } from 'node:fs';

const baseline = JSON.parse(readFileSync(new URL('./baseline.json', import.meta.url), 'utf8'));
const walkMilliseconds = 900;
const attackMilliseconds = 400;

async function openGame(page, profile) {
  // Seed only this browser context, before the shipped module or its audio code runs.
  await page.addInitScript(() => {
    let state = 0xbad5;

    Math.random = () => {
      state = (Math.imul(state, 1_664_525) + 1_013_904_223) >>> 0;

      return state / 0x1_0000_0000;
    };
  });
  await page.clock.install({ time: new Date('2000-01-01T12:00:00Z') });
  await page.goto(process.env.BADSTR_URL);
  await page.clock.pauseAt(new Date('2000-01-01T13:00:00Z'));
  const play = page.getByRole('button', { name: 'Play' });
  const graphics = page.getByRole('combobox', { name: 'Graphics mode' });
  const canvas = page.locator('#game');

  await expect(play).toBeEnabled();
  await graphics.selectOption(profile);
  await play.click();
  await expect(canvas).toBeFocused();
  await expect(play).toBeHidden();
  await expect(graphics).toBeDisabled();

  return canvas;
}

async function readFrame(canvas) {
  return canvas.evaluate(async (element) => {
    const { width, height } = element;
    const pixels = element.getContext('2d').getImageData(0, 0, width, height).data;
    const bytes = await crypto.subtle.digest('SHA-256', pixels);
    const sha256 = Array.from(new Uint8Array(bytes), (byte) =>
      byte.toString(16).padStart(2, '0'),
    ).join('');

    return { width, height, sha256 };
  });
}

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
  await page.keyboard.press('Digit4');
  await page.clock.runFor(500);
  await expectFrame(canvas, 'Stage 1 announcement', frames.stageIntro);
  await page.clock.runFor(5500);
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
