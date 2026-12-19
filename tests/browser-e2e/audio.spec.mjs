import { expect, test } from 'playwright/test';
import { readFileSync } from 'node:fs';
import { afterDeparture, strikeOnThePage } from '../pins/sound-departures/sound-departures.mjs';
import { openGame } from './page.mjs';

// Let Chromium drive the native Web Audio graph without requiring a working speaker device.
test.use({ launchOptions: { args: ['--disable-audio-output'] } });

const reference = JSON.parse(readFileSync(new URL('./audio-controls.json', import.meta.url)));

// Observe the actual native nodes. Keep their connections, methods and audio clock running.
function observeWebAudio() {
  const contexts = [];

  globalThis.playbackSessions = contexts;
  const NativeContext = globalThis.AudioContext;

  globalThis.AudioContext = class extends NativeContext {
    constructor(...args) {
      super(...args);
      const start = performance.now();
      const stamp = () => Math.round((performance.now() - start) * 1000);
      const session = { context: this, events: [], gains: [], noise: [], lookahead: 0 };
      const bookmark = (at) => {
        session.lookahead = Math.max(session.lookahead, at - this.currentTime);
      };

      contexts.push(session);
      let nextPart = 0;
      const createOscillator = this.createOscillator.bind(this);

      this.createOscillator = () => {
        const part = nextPart++;
        const oscillator = createOscillator();
        const setPitch = oscillator.frequency.setValueAtTime.bind(oscillator.frequency);

        oscillator.frequency.setValueAtTime = (frequency, at) => {
          bookmark(at);
          const time = stamp();
          const last = session.events.at(-1);

          if (!last?.tones || last.time !== time) {
            session.events.push({ time, tones: [] });
          }

          session.events.at(-1).tones[part] = frequency;

          return setPitch(frequency, at);
        };

        return oscillator;
      };

      const createGain = this.createGain.bind(this);

      this.createGain = () => {
        const node = createGain();

        if (!session.toneGain) {
          session.toneGain = node;
          const setGain = node.gain.setValueAtTime.bind(node.gain);

          node.gain.setValueAtTime = (gain, at) => {
            bookmark(at);
            session.gains.push(gain);

            return setGain(gain, at);
          };
        }

        return node;
      };

      const createSource = this.createBufferSource.bind(this);

      this.createBufferSource = () => {
        const source = createSource();
        const startSource = source.start.bind(source);

        source.start = (...when) => {
          const duration = source.buffer.duration * 1000;

          session.events.push({ time: stamp(), impact: duration });
          session.noise.push({
            toneGainAtStart: session.gains.at(-1),
            ended: new Promise((resolve) => {
              source.addEventListener('ended', resolve, { once: true });
            }),
          });

          return startSource(...when);
        };

        return source;
      };
    }
  };
}

// Compare the outer parts in the original speaker order. The strike starts a fresh mixer.
function singleSpeaker(frames) {
  const projected = [];
  let previous = 0;

  for (const { time, tones, impact } of frames) {
    if (impact) {
      projected.push([time, 'impact', impact]);
      continue;
    }

    if (time === strikeOnThePage[0].at) {
      previous = 0;
    }

    if (tones[0] || tones[2]) {
      previous = tones[2] && (!tones[0] || previous === 0) ? 2 : 0;
      projected.push([time, 'tone', tones[previous]]);
    }
  }

  return projected;
}

test(`plays the score, toggles music and sound, yields to impact and restarts audio`, async ({
  page,
}) => {
  await page.addInitScript(observeWebAudio);
  await openGame(page);
  expect(
    await page.evaluate(() => globalThis.playbackSessions.map((entry) => entry.context.state)),
  ).toEqual(['running']);
  await page.clock.runFor(8000);

  for (const key of ['F2', 'F1']) {
    for (const expectedGain of [0, 1]) {
      await page.keyboard.press(key);
      await page.clock.runFor(600);
      const gain = await page.evaluate(() => globalThis.playbackSessions[0].gains.at(-1));

      expect(gain, `${key} changes the audible gain`).toBe(expectedGain);
    }
  }

  await page.keyboard.press('Digit3');
  await page.clock.runFor(600);

  await page.clock.runFor(5500);
  await page.keyboard.down('ArrowRight');
  await page.clock.runFor(900);
  await page.keyboard.down('Enter');
  await page.clock.runFor(400);

  await page.evaluate(() => globalThis.dispatchEvent(new Event('blur')));

  await page.clock.runFor(430);
  const impact = await page.evaluate(async () => {
    const audio = globalThis.playbackSessions[0];
    const noise = audio.noise.at(-1);

    if (!noise) {
      throw new Error('missing impact on the stage-one strike');
    }

    await noise.ended;

    return [noise.toneGainAtStart, audio.gains.at(-1)];
  });

  expect(impact, 'tone is muted for the real noise buffer, then restored').toEqual([0, 1]);
  // Ctrl-X ends the game at once, so it is pressed just after the last note of the reference.
  await page.clock.runFor(80);
  await page.keyboard.press('Control+x');
  await page.clock.runFor(500);
  const restart = page.getByRole('button', { name: 'Restart' });

  await expect(restart).toBeEnabled();
  const performance = await page.evaluate(() => {
    const { events, lookahead, context, gains } = globalThis.playbackSessions[0];

    return { events, lookahead, state: context.state, lastGain: gains.at(-1) };
  });

  expect(performance.events[0].tones).toEqual([
    77.76119188867432, 130.7635137184547, 526.1107054983736,
  ]);
  expect(singleSpeaker(performance.events)).toEqual(afterDeparture(reference));
  expect([performance.lookahead, performance.state, performance.lastGain]).toEqual([
    0,
    'closed',
    0,
  ]);
  await restart.click();
  await expect(page.locator('canvas')).toBeFocused();
  expect(
    await page.evaluate(() => globalThis.playbackSessions.map((entry) => entry.context.state)),
  ).toEqual(['closed', 'running']);
  expect(await page.pageErrors()).toEqual([]);
});

test('the sound and music rows control live Web Audio before and during play', async ({ page }) => {
  await page.addInitScript(observeWebAudio);
  await openGame(page);
  await page.clock.runFor(6800);

  async function press(...codes) {
    for (const code of codes) {
      await page.keyboard.press(code);
      await page.clock.runFor(150);
    }
  }

  async function audible() {
    const start = await page.evaluate(() => globalThis.playbackSessions[0].gains.length);

    await page.clock.runFor(800);

    return page.evaluate((from) => {
      const { gains } = globalThis.playbackSessions[0];

      return gains.slice(from - 1).some((gain) => gain > 0);
    }, start);
  }

  expect(await audible()).toBe(true);
  await press('ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter');
  expect(await audible()).toBe(false);
  await press('Enter');
  expect(await audible()).toBe(true);
  await press('ArrowUp', 'ArrowUp', 'ArrowUp', 'Enter');
  await page.clock.runFor(4500);

  await press('Escape', 'ArrowDown', 'ArrowDown', 'Enter');
  expect(await audible()).toBe(false);
  await press('Enter');
  expect(await audible()).toBe(true);
  await press('ArrowUp', 'Enter');
  expect(await audible()).toBe(false);
  await press('Escape');
  expect(await audible()).toBe(false);
  expect(await page.pageErrors()).toEqual([]);
});
