// Offline loudness of every effect as it is heard, against the theme alone. An effect is counted from its
// request to the end of its recording, a loop for one second.
// Usage: node tools/audio/balance.mjs   (needs a build in dist/)
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
import { chromium } from 'playwright';

const root = resolve(import.meta.dirname, '../..');
const types = { '.js': 'text/javascript', '.json': 'application/json' };
const server = createServer(async (request, response) => {
  const path = request.url === '/' ? '/harness.html' : request.url;
  try {
    const body =
      path === '/harness.html'
        ? '<title>balance</title>'
        : await readFile(join(root, 'dist', path));
    response.writeHead(200, { 'content-type': types[extname(path)] ?? 'text/html' });
    response.end(body);
  } catch {
    response.writeHead(404).end();
  }
});
await new Promise((done) => server.listen(0, '127.0.0.1', done));
const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto('http://127.0.0.1:' + server.address().port + '/');
const rows = await page.evaluate(async () => {
  const { browserAudioSink } = await import('/audio/browser-audio-sink.js');
  const { synthesizer } = await import('/audio/synthesizer.js');
  const { AUDIO_INTERVAL_MS } = await import('/audio/time.js');
  const sounds = await import('/sounds/index.js');
  const { default: recordings } = await import('/compiled-sounds.js');
  const { readRecording } = await import('/audio/recording.js');
  const rate = 48000;
  const duration = 5;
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

  async function render(name) {
    const speaker = browserAudioSink(recordings);
    const audio = synthesizer(speaker);

    await speaker.activate();
    audio.enqueue(sounds.streetTheme);
    audio.playMusic();

    for (let tick = 0; tick < 80; tick++) {
      audio.tick();
    }

    const cue = sounds[name]?.cue ?? sounds[name];
    const ends = cue && (cue.loop ? 1 : readRecording(recordings[cue.name]).length / rate);

    if (name === 'streetShake') {
      audio.playNoise(sounds.streetShake);
    } else if (cue) {
      audio.play(cue, 'contact');
    }

    audio.tick();
    const active = [];
    const stops = [];

    for (let ms = AUDIO_INTERVAL_MS; ms < duration * 1000 - 1; ms += AUDIO_INTERVAL_MS) {
      stops.push(graph.suspend(ms / 1000));
    }

    const rendering = graph.startRendering();

    for (const [index, stop] of stops.entries()) {
      await stop;
      const seconds = (index * AUDIO_INTERVAL_MS) / 1000;

      active.push(cue !== undefined && seconds < ends);

      if (cue?.loop && seconds < ends) {
        audio.play(cue, 'held');
      }

      audio.tick();
      await graph.resume();
    }

    const samples = (await rendering).getChannelData(0);

    await speaker.close();

    const tick = AUDIO_INTERVAL_MS / 1000;
    const levels = active.map((on, index) => {
      const window = samples.subarray(
        Math.round(rate * index * tick),
        Math.round(rate * (index + 1) * tick),
      );

      return { on, rms: Math.sqrt(window.reduce((sum, v) => sum + v * v, 0) / window.length) };
    });

    return levels;
  }

  const db = (value) => 20 * Math.log10(Math.max(value, 1e-6));
  const themeOnly = (await render()).filter(({ rms }) => rms > 0.001);
  const theme = db(
    Math.sqrt(themeOnly.reduce((sum, { rms }) => sum + rms ** 2, 0) / themeOnly.length),
  );
  const out = [
    {
      name: 'theme',
      meanDb: +theme.toFixed(1),
      loudestTickDb: +db(Math.max(...themeOnly.map(({ rms }) => rms))).toFixed(1),
      ticks: themeOnly.length,
    },
  ];

  for (const name of Object.keys(sounds)) {
    if (name === 'streetTheme') {
      continue;
    }

    const on = (await render(name)).filter(({ on: sounding, rms }) => sounding && rms > 0.001);

    if (!on.length) {
      continue;
    }

    const mean = db(Math.sqrt(on.reduce((sum, { rms }) => sum + rms ** 2, 0) / on.length));

    out.push({
      name,
      meanDb: +mean.toFixed(1),
      loudestTickDb: +db(Math.max(...on.map(({ rms }) => rms))).toFixed(1),
      ticks: on.length,
    });
  }

  return out;
});

console.log('name'.padEnd(18), 'ticks meanDb loudestDb  vsTheme(mean) vsTheme(loudest)');
const theme = rows[0];

for (const row of rows) {
  console.log(
    row.name.padEnd(18),
    String(row.ticks).padStart(5),
    String(row.meanDb).padStart(6),
    String(row.loudestTickDb).padStart(8),
    (row.meanDb - theme.meanDb).toFixed(1).padStart(10),
    (row.loudestTickDb - theme.loudestTickDb).toFixed(1).padStart(14),
  );
}

await browser.close();
server.close();
