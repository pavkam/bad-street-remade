import { expect } from 'playwright/test';

export async function openGame(page, profile, url = process.env.BADSTR_URL) {
  // Seed only this browser context, before the shipped module or its audio code runs.
  await page.addInitScript(() => {
    let state = 0xbad5;

    Math.random = () => {
      state = (Math.imul(state, 1_664_525) + 1_013_904_223) >>> 0;

      return state / 0x1_0000_0000;
    };
  });
  await page.clock.install({ time: new Date('2000-01-01T12:00:00Z') });
  await page.goto(url);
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

export async function readFrame(canvas) {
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
