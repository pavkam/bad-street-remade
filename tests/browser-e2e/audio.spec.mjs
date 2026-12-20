import { expect, test } from 'playwright/test';
import { readFileSync } from 'node:fs';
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
      const session = { context: this, events: [], gains: [], noise: [], bends: [], lookahead: 0 };
      const bookmark = (at) => {
        session.lookahead = Math.max(session.lookahead, at - this.currentTime);
      };

      contexts.push(session);
      let nextPart = 0;
      const createOscillator = this.createOscillator.bind(this);

      this.createOscillator = () => {
        const oscillator = createOscillator();
        const setPitch = oscillator.frequency.setValueAtTime.bind(oscillator.frequency);
        const bend = oscillator.detune.linearRampToValueAtTime.bind(oscillator.detune);
        const startSource = oscillator.start.bind(oscillator);
        let part;

        // A persistent voice starts before its first note. An impact has its
        // whole sequence of pulses scheduled before it starts and a timed stop.
        oscillator.start = (...when) => {
          if (when.length === 0) {
            part = nextPart++;
          } else {
            const stopSource = oscillator.stop.bind(oscillator);

            session.noise.push({
              toneGainAtStart: session.gains.at(-1),
              ended: new Promise((resolve) => {
                oscillator.addEventListener('ended', resolve, { once: true });
              }),
            });
            oscillator.stop = (end) => {
              if (end !== undefined) {
                session.events.push({ time: stamp(), impact: Math.round((end - when[0]) * 1000) });
              }

              return stopSource(end);
            };
          }

          return startSource(...when);
        };

        oscillator.detune.linearRampToValueAtTime = (cents, end) => {
          session.bends.push({ time: stamp(), part, wave: oscillator.type, cents });

          return bend(cents, end);
        };

        oscillator.frequency.setValueAtTime = (frequency, at) => {
          if (part === undefined) {
            return setPitch(frequency, at);
          }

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
    }
  };
}

// Compare every pitch up to contact with the archived single-speaker performance.
// The new opening starts three seconds earlier and the same notes last 135/128 as long.
function checkTheme(frames) {
  const opening = reference.filter(([time]) => time < 18_000_000);
  const projected = [];
  let previous = 0;

  for (const { time, tones } of frames) {
    if (tones[0] || tones[2]) {
      previous = tones[2] && (!tones[0] || previous === 0) ? 2 : 0;
      projected.push([time, tones[previous]]);
    }
  }

  expect(projected.map(([, pitch]) => pitch)).toEqual(opening.map(([, , pitch]) => pitch));
  const lead = opening[0][0];

  for (const [index, [time]] of projected.entries()) {
    const expected = lead - 3_000_000 + ((opening[index][0] - lead) * 135) / 128;

    // The browser checks the audio clock every 8 ms. The archive rounds to a timer wake.
    expect(Math.abs(time - expected), `music note ${index}`).toBeLessThan(9_000);
  }
}

test(`plays the score, toggles music and sound, yields to impact and restarts audio`, async ({
  page,
}) => {
  await page.addInitScript(observeWebAudio);
  await openGame(page);
  expect(
    await page.evaluate(() => globalThis.playbackSessions.map((entry) => entry.context.state)),
  ).toEqual(['running']);
  // Switch at the same musical phrases as the archived run, then enter the street.
  await page.clock.runFor(5300);

  for (const [key, expectedGain, wait] of [
    ['F2', 0, 600],
    ['F2', 1, 600],
    ['F1', 0, 700],
    ['F1', 1, 1050],
  ]) {
    await page.keyboard.press(key);
    await page.clock.runFor(wait);
    const gain = await page.evaluate(() => globalThis.playbackSessions[0].gains.at(-1));

    expect(gain, `${key} changes the audible gain`).toBe(expectedGain);
  }

  await page.keyboard.press('Digit3');
  await page.clock.runFor(600);

  await page.clock.runFor(5500);
  await page.keyboard.down('ArrowRight');
  await page.clock.runFor(900);
  await page.keyboard.down('Enter');
  await page.clock.runFor(400);

  await page.evaluate(() => globalThis.dispatchEvent(new Event('blur')));

  await page.clock.runFor(200);
  const impact = await page.evaluate(async () => {
    const audio = globalThis.playbackSessions[0];
    const noise = audio.noise.at(-1);

    if (!noise) {
      throw new Error('missing impact on the stage-one strike');
    }

    await noise.ended;

    return [noise.toneGainAtStart, audio.gains.at(-1)];
  });

  expect(impact, 'tone is muted for the impact oscillator, then restored').toEqual([0, 1]);
  // Follow the hit through recovery, the separate street-edge impact and the music's return.
  await page.clock.runFor(750);
  await page.keyboard.press('Control+x');
  await page.clock.runFor(500);
  const restart = page.getByRole('button', { name: 'Restart' });

  await expect(restart).toBeEnabled();
  const performance = await page.evaluate(() => {
    const { events, bends, lookahead, context, gains } = globalThis.playbackSessions[0];

    return { events, bends, lookahead, state: context.state, lastGain: gains.at(-1) };
  });

  expect(performance.events[0].tones).toEqual([
    77.76119188867432, 130.7635137184547, 526.1107054983736,
  ]);
  const hit = performance.events.findIndex((event) => event.impact);

  expect(hit).toBeGreaterThan(0);
  checkTheme(performance.events.slice(0, hit));
  const [contact, ...recovery] = performance.events.slice(hit);

  expect(contact.impact).toBe(80);
  expect(contact.time).toBeCloseTo(15_777_778, -3);
  const edge = recovery.findIndex((event) => event.impact);

  expect(edge).toBe(5);
  expect(recovery[edge].impact).toBe(80);
  const rumble = recovery.slice(0, 3);

  expect(rumble.map(({ tones }) => tones)).toEqual([
    [66.08478650287495, 391.00674789305106, 392.229408142873],
    [66.08478650287495, 360.1957095975386, 392.229408142873],
    [64.98439227803522, 391.00674789305106, 392.229408142873],
  ]);
  expect(rumble.at(-1).time - contact.time).toBeLessThan(167_000);
  // The next two chords of the uninterrupted phrase fit before the street-edge
  // impact. Its noise covers the third while the music continues to advance.
  const resume = rumble.length;

  expect(recovery[resume].time - contact.time).toBeLessThan(230_000);
  expect(recovery.slice(resume, edge).map(({ tones }) => tones)).toEqual([
    [110.28395453393748, 130.15218359354373],
    [110.28395453393748, 130.15218359354373, 329.6292033519905],
  ]);
  expect(recovery[edge + 1].tones).toEqual([
    110.28395453393748, 130.7635137184547, 329.6292033519905,
  ]);
  // The noise owns the speaker at contact, so the rumble starts without bending the theme.
  expect(performance.bends).toEqual([]);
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

test('the impact sounds through its last pulse then falls quiet at both common sample rates', async ({
  page,
}) => {
  await page.goto(process.env.BADSTR_URL);
  const levels = await page.evaluate(async () => {
    const { browserAudioSink } = await import('/dist/audio/browser-audio-sink.js');
    const { impact } = await import('/dist/sounds/impact.js');
    const result = [];
    let randomIndex = 0;

    Math.random = () => ((randomIndex++ * 37) % 251) / 251;

    for (const rate of [44100, 48000]) {
      let rendering;

      // Render the actual Web Audio graph to memory.
      globalThis.AudioContext = class extends globalThis.OfflineAudioContext {
        constructor() {
          super(1, rate / 5, rate);
          rendering = this;
        }

        async resume() {}

        async close() {}
      };
      const speaker = browserAudioSink();

      await speaker.activate();
      speaker.playNoise(impact);
      const samples = (await rendering.startRendering()).getChannelData(0);

      await speaker.close();

      const rms = (start, end) => {
        const window = samples.slice(rate * start, rate * end);
        const energy = window.reduce((sum, value) => sum + value * value, 0);

        return Math.sqrt(energy / window.length);
      };

      result.push([rms(0, 0.02), rms(0.06, 0.08), rms(0.14, 0.2)]);
    }

    return result;
  });

  for (const [attack, tail, quiet] of levels) {
    expect(attack).toBeGreaterThan(0.05);
    expect(tail).toBeGreaterThan(attack * 0.75);
    expect(quiet).toBeLessThan(0.001);
  }
});

test('hits decay, knife sweeps stay audible and the music returns immediately', async ({
  page,
}) => {
  await page.goto(process.env.BADSTR_URL);
  const levels = await page.evaluate(async () => {
    const { browserAudioSink } = await import('/dist/audio/browser-audio-sink.js');
    const { synthesizer } = await import('/dist/audio/synthesizer.js');
    const { AUDIO_INTERVAL_MS } = await import('/dist/audio/time.js');
    const sounds = await import('/dist/sounds/index.js');
    const rate = 48000;
    let graph;

    globalThis.AudioContext = class extends globalThis.OfflineAudioContext {
      constructor() {
        super(1, rate, rate);
        graph = this;
      }

      async resume() {
        if (this.currentTime > 0) {
          await super.resume();
        }
      }

      async close() {}
    };

    async function render(name, { music = false, repeat = false } = {}) {
      const speaker = browserAudioSink();
      const audio = synthesizer(speaker);

      await speaker.activate();

      if (music) {
        audio.enqueue(sounds.streetTheme);
        audio.playMusic();

        for (let tick = 0; tick < 80; tick++) {
          audio.tick();
        }
      }

      audio.play(sounds[name], 1, 'contact');
      audio.tick();

      // Refresh the actual pitches on their normal schedule. Reapplying full gain
      // on each tick would bring back the steady note after the initial thump.
      const stops = [];

      for (let ms = AUDIO_INTERVAL_MS; ms < 990; ms += AUDIO_INTERVAL_MS) {
        stops.push(graph.suspend(ms / 1000));
      }

      const rendering = graph.startRendering();

      for (const [index, stop] of stops.entries()) {
        await stop;

        if (repeat && index === 3) {
          audio.play(sounds[name], 1, 'second slash');
        }

        audio.tick();
        await graph.resume();
      }

      const samples = (await rendering).getChannelData(0);

      await speaker.close();

      return (from, to) => {
        const window = samples.subarray(rate * from, rate * to);

        return Math.sqrt(window.reduce((sum, v) => sum + v * v, 0) / window.length);
      };
    }

    const result = [];

    for (const name of [
      'knockback',
      'lowHit',
      'punch',
      'headbutt',
      'spinningHit',
      'kneeDrive',
      'thugMiddleStrike',
      'thugOuterStrike',
      'heldStrikeFinale',
    ]) {
      const alone = await render(name);
      const mix = await render(name, { music: true });
      // Sample the very first chord after each envelope runs out.
      const resume = name === 'heldStrikeFinale' ? 0.57 : name === 'punch' ? 0.13 : 0.24;

      result.push({
        name,
        onset: alone(0, 0.05),
        sweep: mix(0.08, 0.15),
        tail: alone(0.15, 0.2),
        quiet: alone(resume, 1),
        music: mix(resume, resume + 0.04),
      });
    }

    const repeat = await render('thugOuterStrike', { music: true, repeat: true });

    return { result, secondSwing: repeat(0.3, 0.37) };
  });

  for (const { name, onset, sweep, tail, quiet, music } of levels.result) {
    expect(onset, name).toBeGreaterThan(0.01);

    if (name.startsWith('thug')) {
      expect(sweep, name).toBeGreaterThan(0.04);
      expect(tail, name).toBeGreaterThan(0.02);
    } else {
      expect(tail, name).toBeLessThan(onset * 0.4);
    }

    expect(quiet, name).toBeLessThan(0.001);
    expect(music, name).toBeGreaterThan(0.04);
  }

  expect(levels.secondSwing).toBeGreaterThan(0.04);
});
