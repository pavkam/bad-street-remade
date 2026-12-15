import { replayClock } from '../replays/clock.mjs';
import { openGame } from './page.mjs';

export async function replaySelectedStreet(page, profile, level, observe, url) {
  const clock = replayClock();
  const advance = (ticks) => page.clock.runFor(clock.advanceBrowser(ticks));
  const canvas = await openGame(page, profile, url);

  await advance(117);
  await observe('menu', canvas);

  for (let selection = 1; selection < level; selection++) {
    await page.keyboard.press('Digit1');
    await advance(6);
  }

  await observe('selectedMenu', canvas);
  await page.keyboard.press('Digit4');
  await advance(9);
  await observe('announcement', canvas);
  await advance(99);
  await observe('street', canvas);

  const direction = level === 2 ? 'ArrowLeft' : 'ArrowRight';

  await page.keyboard.down(direction);
  await advance(16);
  await observe('walking', canvas);
  await page.keyboard.down('Enter');
  await advance(7);
  await observe('attack', canvas);
  await page.keyboard.up('Enter');
  await page.keyboard.up(direction);
  await advance(9);
  await observe('released', canvas);
}
