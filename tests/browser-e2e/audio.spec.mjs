import { expect, test } from 'playwright/test';
import { NO_OUTPUT } from '../../dist/audio/index.js';
import { synthesizer } from '../../dist/audio/synthesizer.js';
import { GameParameters } from '../../dist/parameters.js';
import { streetTheme } from '../../dist/sounds/index.js';
import { confirmLastRow, openGame } from './page.mjs';

/** Open the page and make the gesture that unlocks its sound. */
async function openWithSound(page) {
  const canvas = await openGame(page);

  await canvas.click();
  await expect
    .poll(() =>
      page.evaluate(() => globalThis.playbackSessions.map((entry) => entry.context.state)),
    )
    .toEqual(['running']);
}

// Let Chromium drive the native Web Audio graph without requiring a working speaker device.
test.use({ launchOptions: { args: ['--disable-audio-output'] } });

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
      const session = { context: this, events: [], gains: [], ducks: [], lookahead: 0 };
      const bookmark = (at) => {
        session.lookahead = Math.max(session.lookahead, at - this.currentTime);
      };

      contexts.push(session);
      let nextPart = 0;
      const createOscillator = this.createOscillator.bind(this);

      this.createOscillator = () => {
        const oscillator = createOscillator();
        const setPitch = oscillator.frequency.setValueAtTime.bind(oscillator.frequency);
        const startSource = oscillator.start.bind(oscillator);
        let part;

        // The tune's three voices are made first and stay for the whole session.
        oscillator.start = (...when) => {
          part = nextPart++;

          return startSource(...when);
        };

        const observe = (frequency, at) => {
          if (part === undefined || part > 2) {
            return;
          }

          bookmark(at);
          const time = stamp();
          const last = session.events.at(-1);

          if (!last?.tones || last.time !== time) {
            session.events.push({ time, tones: [] });
          }

          session.events.at(-1).tones[part] = frequency;
        };

        oscillator.frequency.setValueAtTime = (frequency, at) => {
          observe(frequency, at);

          return setPitch(frequency, at);
        };

        // Small pitch moves ease in, but the pitch the sink asked for is what the score says.
        const easePitch = oscillator.frequency.setTargetAtTime.bind(oscillator.frequency);

        oscillator.frequency.setTargetAtTime = (frequency, at, constant) => {
          observe(frequency, at);

          return easePitch(frequency, at, constant);
        };

        return oscillator;
      };

      const createBufferSource = this.createBufferSource.bind(this);

      this.createBufferSource = () => {
        const source = createBufferSource();
        const startSource = source.start.bind(source);

        source.start = (...when) => {
          session.events.push({ time: stamp(), sound: Math.round(source.buffer.duration * 1000) });

          return startSource(...when);
        };

        return source;
      };

      const createGain = this.createGain.bind(this);
      let gainsMade = 0;

      // The sink makes its output, then the gain that ducks the tune, then the tune's gate.
      this.createGain = () => {
        const node = createGain();
        const role = ['output', 'duck', 'gate'][gainsMade++];
        const fadeGain = node.gain.setTargetAtTime.bind(node.gain);

        if (role === 'duck' || role === 'gate') {
          node.gain.setTargetAtTime = (gain, at, constant) => {
            // The swell back under an effect is scheduled ahead. Everything else is for now.
            if (role === 'gate') {
              bookmark(at);
            }

            (role === 'gate' ? session.gains : session.ducks).push(gain);

            return fadeGain(gain, at, constant);
          };
        }

        return node;
      };
    }
  };
}

// The page is opened a turn into the game, and only then comes the gesture that unlocks the sound.
// The sound's clock starts there, so the tune, which keeps the game's time, reads that much earlier
// on it, in microseconds.
const FIRST_TURN = 56_000;

/** What the score gives in its first half minute: when each tick with a sound is due, and its three tones. */
function writtenTheme() {
  const frames = [];
  const audio = synthesizer({
    ...NO_OUTPUT,
    playTones: (tones, _attacks, { due }) => frames.push({ time: due * 1000, tones: [...tones] }),
  });

  audio.enqueue(streetTheme, GameParameters.clock.musicRate);
  audio.playMusic();
  audio.timer(0)(30_000);

  return frames;
}

/** Every pitch of all three parts is the one written, and follows the one before when it should. */
function checkTheme(frames) {
  const written = writtenTheme();
  // The last frame may still be sounding.
  const heard = frames
    .slice(0, -1)
    .map(({ time, tones }) => ({ time, tones: [0, 1, 2].map((part) => tones[part] ?? 0) }));

  expect(heard.length).toBeGreaterThan(180);
  expect(heard.map(({ tones }) => tones)).toEqual(
    written.slice(0, heard.length).map(({ tones }) => tones),
  );
  expect(Math.abs(heard[0].time - (written[0].time - FIRST_TURN)), 'first note').toBeLessThan(
    9_000,
  );
  let broken = 0;

  for (let index = 1; index < heard.length; index++) {
    const expected = written[index].time - written[index - 1].time;

    // The browser checks the audio clock every 8 ms.
    broken += Math.abs(heard[index].time - heard[index - 1].time - expected) < 14_000 ? 0 : 1;
  }

  // Each of the four switches of the sound or the music may hold the tune for a moment.
  expect(broken, 'intervals off their written length').toBeLessThanOrEqual(4);
}

test(`plays the score, toggles music and sound, yields to impact and keeps sounding in the next game`, async ({
  page,
}) => {
  await page.addInitScript(observeWebAudio);
  await openWithSound(page);
  // Turn the music and the sound off and on, then enter the street.
  await page.clock.runFor(5300);

  for (const [row, moves, expectedGain, wait] of [
    ['Music', ['ArrowDown', 'ArrowDown', 'ArrowDown'], 0, 600],
    ['Music', [], 1, 600],
    ['All Sound', ['ArrowUp'], 0, 700],
    ['All Sound', [], 1, 1050],
  ]) {
    for (const key of [...moves, 'Enter']) {
      await page.keyboard.press(key);
    }

    await page.clock.runFor(wait);
    const gain = await page.evaluate(() => globalThis.playbackSessions[0].gains.at(-1));

    expect(gain, `${row} changes the audible gain`).toBe(expectedGain);
  }

  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Enter');
  await page.clock.runFor(600);

  await page.clock.runFor(5500);
  await page.keyboard.down('ArrowRight');
  await page.clock.runFor(900);
  await page.keyboard.down('Enter');
  await page.clock.runFor(400);

  await page.keyboard.up('Enter');
  await page.keyboard.up('ArrowRight');
  await page.clock.runFor(950);
  const performance = await page.evaluate(() => {
    const { events, ducks, lookahead, context, gains } = globalThis.playbackSessions[0];

    return { events, ducks, lookahead, state: context.state, gains: gains.length };
  });

  expect(performance.events.find(({ tones }) => tones).tones).toEqual([
    77.76119188867432, 130.7635137184547, 526.1107054983736,
  ]);
  // The shake's hit lasts 80 ms. The headbutt is heard with it.
  const hit = performance.events.findIndex(({ sound }) => sound >= 80 && sound <= 81);

  expect(hit).toBeGreaterThan(0);
  expect(performance.events[hit].time).toBeCloseTo(15_777_778, -3);
  checkTheme(performance.events.slice(0, hit).filter(({ tones }) => tones));
  // Each blow turns the tune down a little, never away, and it swells back.
  expect([...new Set(performance.ducks)].sort()).toEqual([expect.closeTo(0.596, 3), 1]);
  // The tune carries straight on under the hits: no gap longer than a few of its ticks.
  const after = performance.events.slice(hit).filter(({ tones }) => tones?.some(Boolean));

  expect(after.length).toBeGreaterThan(3);
  expect(after[0].time - performance.events[hit].time).toBeLessThan(150_000);
  expect(performance.state).toBe('running');
  // The tune is written a tenth of a second ahead. This page's clock is moved by hand, which the sink
  // follows to within a quarter of a second.
  expect(performance.lookahead).toBeGreaterThan(0);
  expect(performance.lookahead).toBeLessThan(0.36);
  // Leaving the fight and then the game silences it. The next game opens at the menu by itself, on the
  // same unlocked context.
  await page.keyboard.press('Escape');
  await page.clock.runFor(200);
  await confirmLastRow(page);
  await page.clock.runFor(500);
  await confirmLastRow(page);
  await page.clock.runFor(500);
  expect(
    await page.evaluate(
      (from) => globalThis.playbackSessions[0].gains.slice(from),
      performance.gains,
    ),
  ).toContain(0);
  await expect(page.locator('canvas')).toBeFocused();
  expect(
    await page.evaluate(() => globalThis.playbackSessions.map((entry) => entry.context.state)),
  ).toEqual(['running']);
  expect(await page.evaluate(() => globalThis.playbackSessions[0].events.length)).toBeGreaterThan(
    performance.events.length,
  );
  expect(await page.pageErrors()).toEqual([]);
});

test('Down and Enter on the first street play a grab over the running tune', async ({ page }) => {
  await page.addInitScript(observeWebAudio);
  await openWithSound(page);
  await page.clock.runFor(5300);
  await page.keyboard.press('Enter');
  await page.clock.runFor(6100);
  await page.keyboard.down('ArrowRight');
  await page.clock.runFor(900);
  await page.keyboard.up('ArrowRight');
  const start = await page.evaluate(() => globalThis.playbackSessions[0].events.length);

  await page.keyboard.down('ArrowDown');
  await page.keyboard.down('Enter');
  await page.clock.runFor(250);
  await page.keyboard.up('Enter');
  await page.keyboard.up('ArrowDown');
  await page.clock.runFor(700);
  const { recent, ducks } = await page.evaluate((from) => {
    const session = globalThis.playbackSessions[0];

    return { recent: session.events.slice(from), ducks: session.ducks };
  }, start);
  const sounds = recent.filter(({ sound }) => sound);
  const tune = recent.filter(({ tones }) => tones?.some(Boolean));

  expect(sounds.length).toBeGreaterThanOrEqual(2);
  // A grab is a blow: it turns the tune down a little while it rings, and the tune swells back.
  expect([...new Set(ducks)].sort()).toEqual([expect.closeTo(0.596, 3), 1]);
  expect(ducks.at(-1)).toBe(1);

  for (const [index, { time }] of tune.slice(1).entries()) {
    expect(time - tune[index].time).toBeLessThan(300_000);
  }
});

test('the sound and music rows control live Web Audio before and during play', async ({ page }) => {
  await page.addInitScript(observeWebAudio);
  await openWithSound(page);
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
    const { streetShake } = await import('/dist/sounds/street-shake.js');
    const { default: recordings } = await import('/dist/compiled-sounds.js');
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
      const speaker = browserAudioSink(recordings);

      await speaker.activate();
      speaker.playNoise(streetShake);
      const samples = (await rendering.startRendering()).getChannelData(0);

      await speaker.close();

      // The master bus's limiter looks ahead, so everything reaches the output 6 ms late.
      const rms = (start, end) => {
        const window = samples.slice(rate * (start + 0.006), rate * (end + 0.006));
        const energy = window.reduce((sum, value) => sum + value * value, 0);

        return Math.sqrt(energy / window.length);
      };

      result.push([rms(0, 0.02), rms(0.06, 0.08), rms(0.14, 0.2)]);
    }

    return result;
  });

  for (const [attack, tail, quiet] of levels) {
    expect(attack).toBeGreaterThan(0.04);
    // The hit strikes hard, sinks, and still sounds through its last tenth before it fades out.
    expect(tail).toBeGreaterThan(attack * 0.1);
    expect(tail).toBeLessThan(attack * 0.6);
    expect(quiet).toBeLessThan(0.001);
  }
});

test('every cue is heard over the tune, sounds the same each time and ends', async ({ page }) => {
  await page.goto(process.env.BADSTR_URL);
  const results = await page.evaluate(async () => {
    const { browserAudioSink } = await import('/dist/audio/browser-audio-sink.js');
    const { synthesizer } = await import('/dist/audio/synthesizer.js');
    const { AUDIO_INTERVAL_MS } = await import('/dist/audio/time.js');
    const sounds = await import('/dist/sounds/index.js');
    const { default: recordings } = await import('/dist/compiled-sounds.js');
    const { readRecording } = await import('/dist/audio/recording.js');
    const rate = 48000;
    // Both strikes fall on a tick of the offline clock. A long sound has ended before it is struck
    // again, so the second strike and the end of the recording move out with its length.
    let strikes;
    let duration;
    const schedule = (seconds) => {
      const apart = Math.max(22, Math.ceil((seconds * 1000) / AUDIO_INTERVAL_MS) + 1);

      strikes = [12, 12 + apart];
      duration = Math.max(3, ((13 + apart) * AUDIO_INTERVAL_MS) / 1000 + seconds + 0.5);
    };

    let graph;

    globalThis.AudioContext = class extends globalThis.OfflineAudioContext {
      constructor() {
        super(1, rate * duration, rate);
        graph = this;
      }

      async resume() {
        if (this.currentTime > 0) {
          await super.resume();
        }
      }

      async close() {}
    };

    /** The mix with the sound asked for at two ticks, over the theme or over silence. */
    async function render(cue, music) {
      const speaker = browserAudioSink(recordings);
      const audio = synthesizer(speaker);

      await speaker.activate();

      if (music) {
        audio.enqueue(sounds.streetTheme);
        audio.playMusic();
      }

      const stops = [];

      for (let ms = AUDIO_INTERVAL_MS; ms < duration * 1000 - 1; ms += AUDIO_INTERVAL_MS) {
        stops.push(graph.suspend(ms / 1000));
      }

      const rendering = graph.startRendering();

      for (const [index, stop] of stops.entries()) {
        await stop;

        if (cue && strikes.includes(index)) {
          audio.play(cue, 'contact');
        }

        audio.tick();
        await graph.resume();
      }

      const samples = (await rendering).getChannelData(0);

      await speaker.close();

      return { samples, starts: strikes.map((index) => stops.length && index) };
    }

    const tick = AUDIO_INTERVAL_MS / 1000;
    const at = (seconds) => Math.round(seconds * rate);
    const rms = (x) => Math.sqrt(x.reduce((sum, v) => sum + v * v, 0) / x.length);
    const results = [];

    for (const [name, cue] of Object.entries(sounds)) {
      if (!cue.priority || cue.loop) {
        continue;
      }

      const seconds = readRecording(recordings[cue.name]).length / rate;

      schedule(seconds);
      const { samples: theme } = await render(undefined, true);
      const { samples: alone } = await render(cue, false);
      const { samples: mix } = await render(cue, true);
      // The context suspends on a block of 128 frames at or after the tick.
      const starts = strikes.map((index) => Math.ceil(at((index + 1) * tick) / 128) * 128);
      const length = at(0.5);
      const [first, second] = starts.map((start) => alone.subarray(start, start + length));
      const difference = Math.max(...first.map((value, i) => Math.abs(value - second[i])));
      const afterwards = alone.subarray(starts[1] + at(Math.max(0.9, seconds)));
      /** The largest jump between two samples: a click shows as one the parts do not have. */
      const steepest = (x) =>
        x.reduce((most, v, i) => (i ? Math.max(most, Math.abs(v - x[i - 1])) : most), 0);

      results.push({
        name,
        onset: rms(first.subarray(0, at(0.08))),
        difference,
        tail: rms(afterwards),
        // The tune is still there while the sound plays and after it.
        under: rms(mix.subarray(starts[0], starts[0] + at(0.2))),
        later: rms(mix.subarray(-at(0.4))) / rms(theme.subarray(-at(0.4))),
        jump: steepest(mix) - steepest(alone) - steepest(theme),
      });
    }

    return results;
  });

  expect(results.length).toBe(48);

  for (const { name, onset, difference, tail, under, later, jump } of results) {
    expect(onset, name).toBeGreaterThan(0.004);
    expect(difference, `${name} sounds the same twice`).toBeLessThan(0.001);
    expect(tail, name).toBeLessThan(0.001);
    expect(under, name).toBeGreaterThan(0.01);
    expect(later, `${name} leaves the tune as it was`).toBeCloseTo(1, 1);
    expect(jump, `${name} does not click`).toBeLessThan(0.05);
  }
});

test('long effects let the tune swell back, and a cut-off strike does not click', async ({
  page,
}) => {
  await page.goto(process.env.BADSTR_URL);
  const { pitched, retriggers, ducked } = await page.evaluate(async () => {
    const { browserAudioSink } = await import('/dist/audio/browser-audio-sink.js');
    const { synthesizer } = await import('/dist/audio/synthesizer.js');
    const { GameParameters } = await import('/dist/parameters.js');
    const sounds = await import('/dist/sounds/index.js');
    const { default: recordings } = await import('/dist/compiled-sounds.js');
    const rate = 48000;
    const duration = 6;
    let graph;

    globalThis.AudioContext = class extends globalThis.OfflineAudioContext {
      constructor() {
        super(1, rate * duration, rate);
        graph = this;
      }

      async resume() {
        if (this.currentTime > 0) {
          await super.resume();
        }
      }

      async close() {}
    };

    /** The game's own clock: `ask` runs every 8 ms with the time of that wake. */
    async function render(ask, music = true) {
      const speaker = browserAudioSink(recordings);
      const audio = synthesizer(speaker);

      await speaker.activate();

      if (music) {
        audio.enqueue(sounds.streetTheme, GameParameters.clock.musicRate);
        audio.playMusic();
      }

      const tick = audio.timer(0);
      const stops = [];

      for (let ms = 8; ms < duration * 1000 - 8; ms += 8) {
        stops.push([ms, graph.suspend(ms / 1000)]);
      }

      const rendering = graph.startRendering();

      for (const [ms, stop] of stops) {
        await stop;
        ask(audio, ms);
        tick(ms);
        await graph.resume();
      }

      const samples = (await rendering).getChannelData(0);

      await speaker.close();

      return samples;
    }

    const rms = (x) => Math.sqrt(x.reduce((sum, v) => sum + v * v, 0) / x.length);
    const steepest = (x) =>
      x.reduce((most, v, i) => (i ? Math.max(most, Math.abs(v - x[i - 1])) : most), 0);
    const theme = await render(() => {});
    const pitched = [];

    for (const name of ['jump', 'purseSpin', 'purseThrow', 'extraLife']) {
      const ask = (audio, ms) => {
        // The granny asks again with each turn of her purse, three times in all.
        if (ms === 800 || (name === 'purseSpin' && (ms === 1024 || ms === 1248))) {
          audio.play(sounds[name], 'granny');
        }

        if (name === 'purseSpin' && ms === 2000) {
          audio.stop(sounds[name]);
        }
      };

      const mix = await render(ask);
      const alone = await render(ask, false);

      pitched.push({
        name,
        heard: rms(alone.subarray(rate * 0.8, rate * 1.4)),
        silentAfter: rms(alone.subarray(rate * 5)),
        later: rms(mix.subarray(rate * 4)) / rms(theme.subarray(rate * 4)),
      });
    }

    const retriggers = [];

    for (const [name, every] of [
      ['playerDown', 112],
      ['explosion', 104],
      ['kick', 80],
    ]) {
      const once = await render((audio, ms) => ms === 800 && audio.play(sounds[name], 'once'));
      const often = await render((audio, ms) => {
        if (ms >= 800 && ms < 2000 && (ms - 800) % every === 0) {
          audio.play(sounds[name], 'again');
        }
      });

      retriggers.push({ name, jump: steepest(often) - steepest(once) });
    }

    // The overhead hold rings for a second and a half: what is left of the mix beside it is the tune.
    const hold = (audio, ms) => {
      if (ms >= 800 && ms < 2300 && (ms - 800) % 56 === 0) {
        audio.play(sounds.fightCloud, 'holding');
      } else if (ms === 2300) {
        audio.stop(sounds.fightCloud);
      }
    };

    const mix = await render(hold);
    const alone = await render(hold, false);
    const tune = mix.map((value, i) => value - alone[i]);
    const share = (from, to) =>
      rms(tune.subarray(rate * from, rate * to)) / rms(theme.subarray(rate * from, rate * to));
    const tenths = (from, count) =>
      Array.from({ length: count }, (_, i) => share(from + i / 4, from + (i + 1) / 4));
    const ducked = {
      under: share(1, 2.2),
      after: share(3, 5),
      quietest: Math.min(...tenths(0.5, 16)),
      jump: steepest(mix) - steepest(alone) - steepest(theme),
    };

    return { pitched, retriggers, ducked };
  });

  for (const { name, heard, silentAfter, later } of pitched) {
    expect(heard, name).toBeGreaterThan(0.02);
    expect(silentAfter, `${name} leaves no voice sounding`).toBeLessThan(0.001);
    expect(later, `${name} leaves the tune as loud as before`).toBeGreaterThan(0.85);
    expect(later, `${name} leaves the tune as loud as before`).toBeLessThan(1.15);
  }

  expect(ducked.under, 'the tune is turned down under the hold').toBeLessThan(0.7);
  expect(ducked.after, 'and swells back').toBeGreaterThan(0.85);
  expect(ducked.quietest, 'it never drops out').toBeGreaterThan(0.15);
  expect(ducked.jump, 'neither way clicks').toBeLessThan(0.05);

  for (const { name, jump } of retriggers) {
    expect(jump, `${name} cut off by the next does not click`).toBeLessThan(0.08);
  }
});

test('the browser decodes every recording to the very samples the page reads from it', async ({
  page,
}) => {
  await page.goto(process.env.BADSTR_URL);
  const files = await page.evaluate(async () => {
    const { default: recordings } = await import('/dist/compiled-sounds.js');
    const { readRecording, RECORDING_RATE } = await import('/dist/audio/recording.js');
    const context = new globalThis.OfflineAudioContext(1, 1, RECORDING_RATE);

    return Promise.all(
      Object.entries(recordings).map(async ([name, base64]) => {
        const read = readRecording(base64);
        const bytes = Uint8Array.from(atob(base64), (letter) => letter.charCodeAt(0));
        const decoded = (await context.decodeAudioData(bytes.buffer)).getChannelData(0);
        const furthest = read.reduce((most, v, i) => Math.max(most, Math.abs(v - decoded[i])), 0);

        return { name, padding: decoded.length - read.length, furthest };
      }),
    );
  });

  expect(files.length).toBe(50);

  for (const { name, padding, furthest } of files) {
    expect(padding, `${name} has nothing added at its ends`).toBe(0);
    expect(furthest, name).toBeLessThan(1.1 / 32768);
  }
});

test('a page that wakes late plays the same tune as a prompt one, sample for sample', async ({
  page,
}) => {
  await page.goto(process.env.BADSTR_URL);
  const { furthest, loudest, withoutHold } = await page.evaluate(async () => {
    const { browserAudioSink } = await import('/dist/audio/browser-audio-sink.js');
    const { synthesizer } = await import('/dist/audio/synthesizer.js');
    const { GameParameters } = await import('/dist/parameters.js');
    const { streetTheme } = await import('/dist/sounds/index.js');
    const rate = 48000;
    const seconds = 6;
    let graph;

    globalThis.AudioContext = class extends globalThis.OfflineAudioContext {
      constructor() {
        super(1, rate * seconds, rate);
        graph = this;
      }

      async resume() {
        if (this.currentTime > 0) {
          await super.resume();
        }
      }

      async close() {}
    };

    /** The tune with the page awake at these moments. 8 ms are a whole number of audio blocks. */
    async function render(isAwake) {
      const speaker = browserAudioSink();
      const audio = synthesizer(speaker);

      await speaker.activate();
      audio.enqueue(streetTheme, GameParameters.clock.musicRate);
      audio.playMusic();
      const tick = audio.timer(0);
      const stops = [];

      for (let wake = 1; wake * 8 < seconds * 1000 - 8; wake++) {
        if (isAwake(wake)) {
          stops.push([wake * 8, graph.suspend((wake * 8) / 1000)]);
        }
      }

      const rendering = graph.startRendering();

      for (const [ms, stop] of stops) {
        await stop;
        tick(ms);
        await graph.resume();
      }

      return (await rendering).getChannelData(0);
    }

    const prompt = await render(() => true);
    // Held up for 24 to 88 ms at a time.
    const late = await render((wake) => wake < 4 || [0, 4, 11, 22].includes(wake % 25));

    const apart = (a, b) => a.reduce((most, v, i) => Math.max(most, Math.abs(v - b[i])), 0);

    // Firefox has no such method. Its plucks have to sink just the same.
    delete globalThis.AudioParam.prototype.cancelAndHoldAtTime;

    return {
      furthest: apart(prompt, late),
      withoutHold: apart(prompt, await render(() => true)),
      loudest: prompt.reduce((most, v) => Math.max(most, Math.abs(v)), 0),
    };
  });

  expect(loudest).toBeGreaterThan(0.05);
  expect(furthest).toBeLessThan(0.001);
  expect(withoutHold).toBeLessThan(0.001);
});
