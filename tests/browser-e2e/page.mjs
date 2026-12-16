import { expect } from 'playwright/test';
import { GameParameters } from '../../dist/game/parameters.js';
import { UPDATES_PER_FRAME } from '../../dist/game/units.js';
import { FROZEN_STAGE_CARD_UPDATES } from '../adapters/recorded/frozen-stage-card.mjs';

/**
 * The frames the "STAGE n" card of the recorded pages stood longer than the original's, and than the
 * game's. The pictures here were captured from the tag's page. A test that goes through the card waits
 * these frames in the menu, before it chooses the stage, and as many less at the card: everything from the
 * first picture of the street on then happens at the recorded moment.
 */
export const FROZEN_CARD_EXTRA_FRAMES =
  (FROZEN_STAGE_CARD_UPDATES - GameParameters.stage.startMessageUpdates) / UPDATES_PER_FRAME;

export async function openGame(page, profile, url = process.env.BADSTR_URL) {
  // Seed only this browser context, before the shipped module or its audio code runs.
  await page.addInitScript(() => {
    let state = 0xbad5;

    Math.random = () => {
      state = (Math.imul(state, 1_664_525) + 1_013_904_223) >>> 0;

      return state / 0x1_0000_0000;
    };
  });
  // Count the pictures the game puts on its canvas.
  await page.addInitScript(() => {
    const { prototype } = globalThis.CanvasRenderingContext2D;
    const { putImageData } = prototype;

    globalThis.shownFrames = 0;

    prototype.putImageData = function (...args) {
      globalThis.shownFrames++;

      return putImageData.apply(this, args);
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

/**
 * What a page of an author's own lets a test read of its game: the stage number, the stage clock and the
 * street the player stands in. The page keeps its `BrowserGame` in `globalThis.trialGame`, and a
 * `BrowserGame` keeps its game private (nothing in the game needs it public), so this is the one place
 * that reaches for it.
 */
export function readGameState(page) {
  return page.evaluate(() => {
    const { session } = globalThis.trialGame.game.components;

    return {
      stageNumber: session.active.stageNumber,
      secondsRemaining: session.clock.secondsRemaining,
      streetId: session.active.streetId,
    };
  });
}

/** How many pictures the game has shown since the page was opened. */
export function shownFrames(page) {
  return page.evaluate(() => globalThis.shownFrames);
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
