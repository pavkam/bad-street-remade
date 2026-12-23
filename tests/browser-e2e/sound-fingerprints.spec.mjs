import { expect, test } from 'playwright/test';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { format, resolveConfig } from 'prettier';

// What every cue sounds like, rendered by the shipped synthesizer and browser sink in an offline Web
// Audio graph, alone and over the street theme, and compared with tests/sound-fingerprints/. A run
// never rewrites those files: `npm run sounds:update` does, and their diff shows what changed.

test.use({ launchOptions: { args: ['--disable-audio-output'] } });

const GOLDEN = new URL('../sound-fingerprints/', import.meta.url);
const UPDATE = process.env.BADSTR_SOUNDS_UPDATE === '1';

/** Loudness in dB under which a part of a sound is taken for silence when comparing. */
const QUIET = -45;
/** How far a measure may move before the sound counts as changed. */
const TOLERANCE = {
  milliseconds: 20,
  level: 1.5,
  peak: 0.5,
  band: 1,
  centroid: 0.03,
  pitch: 0.02,
};
/** A cue alone must peak above this, and this share of its spectrum must be there over the theme. */
const AUDIBLE_PEAK = -30;
const PRESENT_OVER_THEME = 0.7;

/** Runs in the page: render every cue and measure it. */
async function fingerprints() {
  const { browserAudioSink } = await import('/dist/audio/browser-audio-sink.js');
  const { synthesizer } = await import('/dist/audio/synthesizer.js');
  const { GameParameters } = await import('/dist/parameters.js');
  const sounds = await import('/dist/sounds/index.js');
  const { default: recordings } = await import('/dist/compiled-sounds.js');
  const rate = 48000;
  const seconds = 4;
  const askAt = 504;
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

  /** The theme if asked for, and one cue at half a second, on the game's own clock. */
  async function render(name, music) {
    const speaker = browserAudioSink(recordings);
    const audio = synthesizer(speaker);

    await speaker.activate();

    if (music) {
      audio.enqueue(sounds.streetTheme, GameParameters.clock.musicRate);
      audio.playMusic();
    }

    // The sink writes the tune this many milliseconds ahead. Begun that much earlier, it meets each cue
    // at the notes that the files were measured over.
    const tick = audio.timer(-100);
    const stops = [];

    for (let ms = 8; ms < seconds * 1000 - 8; ms += 8) {
      stops.push([ms, graph.suspend(ms / 1000)]);
    }

    const rendering = graph.startRendering();
    const cue = sounds[name];

    for (const [ms, stop] of stops) {
      await stop;

      if (name === 'streetShake' && ms === askAt) {
        audio.playNoise(cue);
      } else if (cue?.loop) {
        // A held sound is asked for again for as long as the hold lasts.
        if (ms >= askAt && ms < askAt + 1000 && (ms - askAt) % 56 === 0) {
          audio.play(cue, 'fingerprint');
        } else if (ms === askAt + 1000) {
          audio.stop(cue);
        }
      } else if (cue && ms === askAt) {
        audio.play(cue, 'fingerprint');
      }

      tick(ms);
      await graph.resume();
    }

    const samples = (await rendering).getChannelData(0).slice();

    await speaker.close();

    return samples;
  }

  const db = (value) => Math.max(-90, 20 * Math.log10(value || 1e-9));
  const tenth = (value) => Math.round(value * 10) / 10;
  const rms = (x, from, to) => {
    let sum = 0;

    for (let i = from; i < to; i++) {
      sum += x[i] * x[i];
    }

    return Math.sqrt(sum / Math.max(1, to - from));
  };

  /** Magnitudes of one windowed stretch, by a radix-2 transform. */
  function spectrum(x, from, size) {
    const re = new Float64Array(size);
    const im = new Float64Array(size);

    for (let i = 0; i < size; i++) {
      re[i] = (x[from + i] ?? 0) * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / size));
    }

    for (let i = 1, j = 0; i < size; i++) {
      let bit = size >> 1;

      for (; j & bit; bit >>= 1) {
        j ^= bit;
      }

      j ^= bit;

      if (i < j) {
        [re[i], re[j]] = [re[j], re[i]];
      }
    }

    for (let span = 2; span <= size; span *= 2) {
      for (let start = 0; start < size; start += span) {
        for (let k = 0; k < span / 2; k++) {
          const angle = (-2 * Math.PI * k) / span;
          const a = start + k;
          const b = a + span / 2;
          const tr = re[b] * Math.cos(angle) - im[b] * Math.sin(angle);
          const ti = re[b] * Math.sin(angle) + im[b] * Math.cos(angle);

          re[b] = re[a] - tr;
          im[b] = im[a] - ti;
          re[a] += tr;
          im[a] += ti;
        }
      }
    }

    return Float64Array.from({ length: size / 2 }, (_, i) => Math.hypot(re[i], im[i]));
  }

  const FRAME = 4096;
  const BAND_EDGES = [0, 200, 800, 2000, 5000, 24000];

  function measure(x) {
    let first = -1;
    let last = -1;
    let peak = 0;

    for (let i = 0; i < x.length; i++) {
      const size = Math.abs(x[i]);

      peak = Math.max(peak, size);

      if (size > 0.001) {
        first = first < 0 ? i : first;
        last = i;
      }
    }

    if (first < 0) {
      return { silent: true };
    }

    const bin = rate / 100;
    const envelope = [];

    for (let from = first; from <= last; from += bin) {
      envelope.push(Math.round(db(rms(x, from, Math.min(x.length, from + bin)))));
    }

    let onsets = 0;

    for (let i = 0; i < envelope.length; i++) {
      const before = envelope[i - 2] ?? -90;

      if (
        envelope[i] > -40 &&
        envelope[i] - before > 6 &&
        !(envelope[i - 1] - (envelope[i - 3] ?? -90) > 6)
      ) {
        onsets++;
      }
    }

    const power = new Float64Array(FRAME / 2);
    const pitch = [];

    for (let from = first; from <= last; from += FRAME / 2) {
      const frame = spectrum(x, from, FRAME);
      let top = 1;

      for (let i = 1; i < frame.length - 1; i++) {
        power[i] += frame[i] ** 2;
        top = frame[i] > frame[top] ? i : top;
      }

      // A parabola through the strongest bin and its neighbours places the peak between bins.
      const [a, b, c] = [frame[top - 1], frame[top], frame[top + 1]];
      const shift = (0.5 * (a - c)) / (a - 2 * b + c || 1);

      pitch.push(
        db(rms(x, from, from + FRAME)) > -40 ? Math.round(((top + shift) * rate) / FRAME) : 0,
      );
    }

    const total = power.reduce((sum, v) => sum + v, 0);
    const centroid = power.reduce((sum, v, i) => sum + v * ((i * rate) / FRAME), 0) / total;
    const bands = BAND_EDGES.slice(1).map((high, band) => {
      const low = BAND_EDGES[band];
      let sum = 0;

      for (let i = 0; i < power.length; i++) {
        const hz = (i * rate) / FRAME;

        sum += hz >= low && hz < high ? power[i] : 0;
      }

      return Math.max(-90, Math.round(10 * Math.log10(sum / total || 1e-9)));
    });

    return {
      startMs: Math.round((first * 1000) / rate - askAt),
      durationMs: Math.round(((last - first) * 1000) / rate),
      peakDb: tenth(db(peak)),
      onsets,
      centroidHz: Math.round(centroid),
      bandsDb: bands,
      envelopeDb: envelope,
      pitchHz: pitch,
    };
  }

  /** How much of the cue's own spectrum is in the mix with the theme, whatever its phase there. */
  function present(alone, mix) {
    let kept = 0;
    let all = 0;

    for (let from = 0; from + FRAME <= alone.length; from += FRAME / 2) {
      if (db(rms(alone, from, from + FRAME)) < -40) {
        continue;
      }

      const own = spectrum(alone, from, FRAME);
      const both = spectrum(mix, from, FRAME);

      for (let i = 0; i < own.length; i++) {
        kept += Math.min(own[i], both[i]);
        all += own[i];
      }
    }

    return all ? kept / all : 0;
  }

  const presence = {};
  const theme = await render(undefined, true);
  const results = { streetTheme: measure(theme) };

  // The theme is measured over its first second and a half; it is the same tune from then on.
  results.streetTheme.envelopeDb = results.streetTheme.envelopeDb.slice(0, 150);

  for (const name of Object.keys(sounds)) {
    if (name === 'streetTheme') {
      continue;
    }

    const alone = await render(name, false);
    const mix = await render(name, true);
    const fingerprint = measure(alone);

    if (!fingerprint.silent) {
      // The mix from the request to where the cue ends, so that the ducking is pinned too.
      const from = (askAt * rate) / 1000;
      const bins = Math.ceil((fingerprint.startMs + fingerprint.durationMs) / 50) + 4;

      fingerprint.overThemeDb = Array.from({ length: bins }, (_, i) =>
        Math.round(db(rms(mix, from + (i * rate) / 20, from + ((i + 1) * rate) / 20))),
      );
    }

    results[name] = fingerprint;
    presence[name] = present(alone, mix);
  }

  return { results, presence };
}

/** Each way the sound differs from its golden file, in words. */
function differences(golden, now) {
  const found = [];
  const near = (label, a, b, allowed) => {
    if (!(Math.abs(a - b) <= allowed)) {
      found.push(`${label} was ${a}, is ${b}`);
    }
  };

  const series = (label, a = [], b = [], differs) => {
    const at = Array.from({ length: Math.max(a.length, b.length) }, (_, i) => i).filter((i) =>
      differs(a[i], b[i]),
    );

    if (at.length) {
      const i = at[0];

      found.push(`${label} differs in ${at.length} steps, first at step ${i}: ${a[i]} to ${b[i]}`);
    }
  };

  const level = (a = -90, b = -90) => Math.max(a, b) > QUIET && Math.abs(a - b) > TOLERANCE.level;

  near('startMs', golden.startMs, now.startMs, TOLERANCE.milliseconds);
  near('durationMs', golden.durationMs, now.durationMs, TOLERANCE.milliseconds);
  near('peakDb', golden.peakDb, now.peakDb, TOLERANCE.peak);
  near('onsets', golden.onsets, now.onsets, 0);
  near('centroidHz', golden.centroidHz, now.centroidHz, golden.centroidHz * TOLERANCE.centroid);
  series(
    'band energy',
    golden.bandsDb,
    now.bandsDb,
    (a, b) => Math.max(a, b) > -30 && Math.abs(a - b) > TOLERANCE.band,
  );
  series('loudness (10 ms steps)', golden.envelopeDb, now.envelopeDb, level);
  series(
    'pitch (43 ms steps)',
    golden.pitchHz,
    now.pitchHz,
    (a = 0, b = 0) => Math.abs(a - b) > Math.max(a, b) * TOLERANCE.pitch,
  );
  series('loudness over the theme (50 ms steps)', golden.overThemeDb, now.overThemeDb, level);

  return found;
}

test('every cue sounds as its fingerprint says, alone and over the theme', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto(process.env.BADSTR_URL);
  const { results, presence } = await page.evaluate(fingerprints);
  const file = (name) => new URL(`${name}.json`, GOLDEN);

  for (const [name, now] of Object.entries(results)) {
    expect.soft(now.silent, `${name} is silent`).toBeUndefined();

    if (name !== 'streetTheme') {
      expect.soft(now.peakDb, `${name} is too quiet to hear`).toBeGreaterThan(AUDIBLE_PEAK);
      expect
        .soft(presence[name], `${name} is lost under the theme`)
        .toBeGreaterThan(PRESENT_OVER_THEME);
    }
  }

  if (UPDATE) {
    const config = await resolveConfig(file('x').pathname);

    rmSync(GOLDEN, { recursive: true, force: true });
    mkdirSync(GOLDEN, { recursive: true });

    for (const [name, now] of Object.entries(results)) {
      writeFileSync(file(name), await format(JSON.stringify(now), { ...config, parser: 'json' }));
    }

    return;
  }

  for (const [name, now] of Object.entries(results)) {
    const found = existsSync(file(name))
      ? differences(JSON.parse(readFileSync(file(name), 'utf8')), now)
      : ['has no fingerprint: run npm run sounds:update'];

    expect.soft(found, `the sound of ${name} changed`).toEqual([]);
  }

  expect(
    readdirSync(GOLDEN).filter((entry) => !(entry.replace('.json', '') in results)),
    'fingerprints of cues that are gone',
  ).toEqual([]);
});
