// Real-time capture of the shipped synthesizer and browser sink in headless Chromium.
// usage: node tools/audio/capture.mjs <scenario> <seconds> <out.wav>   (scenario: theme | theme-title | effect:<name>)
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, extname, join, resolve } from 'node:path';
import { chromium } from 'playwright';

const root = resolve(import.meta.dirname, '../..');
// Capture another build (for example a checkout of an older revision) by pointing DIST at its dist folder.
const dist = process.env.DIST ?? join(root, 'dist');
const types = { '.js': 'text/javascript', '.json': 'application/json', '.html': 'text/html' };
const server = createServer(async (request, response) => {
  const path = request.url === '/' ? '/harness.html' : request.url.split('?')[0];
  try {
    const body =
      path === '/harness.html'
        ? '<!doctype html><title>capture</title>'
        : await readFile(join(dist, path));
    response.writeHead(200, { 'content-type': types[extname(path)] ?? 'text/html' });
    response.end(body);
  } catch {
    response.writeHead(404).end();
  }
});
await new Promise((done) => server.listen(0, '127.0.0.1', done));
const { port } = server.address();

/** Record a scenario. The sink code is the production one; only the destination is tapped. */
export async function capture(scenario, seconds) {
  const browser = await chromium.launch({
    args: ['--autoplay-policy=no-user-gesture-required', '--disable-audio-output'],
  });
  const page = await browser.newPage();
  await page.addInitScript(() => {
    const Native = globalThis.AudioContext;
    globalThis.captured = [];
    globalThis.AudioContext = class extends Native {
      constructor(...args) {
        super(...args);
        const tap = this.createScriptProcessor(2048, 1, 1);
        const sink = super.destination;
        const bus = this.createGain();
        bus.connect(sink);
        bus.connect(tap);
        const mute = this.createGain();
        mute.gain.value = 0;
        tap.connect(mute).connect(sink);
        tap.onaudioprocess = (event) => {
          globalThis.captured.push(new Float32Array(event.inputBuffer.getChannelData(0)));
        };
        globalThis.captureRate = this.sampleRate;
        Object.defineProperty(this, 'destination', { value: bus });
      }
    };
  });
  await page.goto('http://127.0.0.1:' + port + '/');
  const result = await page.evaluate(
    async ({ scenario, seconds }) => {
      const { browserAudioSink } = await import('/audio/browser-audio-sink.js');
      const { synthesizer } = await import('/audio/synthesizer.js');
      const { track } = await import('/audio/index.js');
      const sounds = await import('/sounds/index.js');
      const sink = browserAudioSink();
      const audio = synthesizer(sink);
      await sink.activate();
      const theme = track(
        sounds.streetTheme.parts,
        scenario.startsWith('theme-title') ? { entersAfterMs: 32222, pauseMs: 417 } : {},
      );
      audio.enqueue(theme);
      audio.playMusic();
      const tick = audio.timer(performance.now());
      const timer = setInterval(() => tick(performance.now()), 8);
      const log = [];
      const t0 = performance.now();
      const mark = (what) => log.push([Math.round(performance.now() - t0), what]);
      if (scenario === 'sweep') {
        // A rising sine in 96-cent steps, one per tick, like a sampled glide or fall.
        audio.playMusic = () => undefined;
        clearInterval(timer);
        const voicing = { waves: ['sine'], bendMs: 0 };
        for (let i = 0; i < 24; i++) {
          setTimeout(() => sink.playTones([300 * 2 ** ((i * 96) / 1200)], voicing), 200 + i * 27.8);
        }
        setTimeout(() => sink.silence(), 200 + 24 * 27.8);
      }
      if (scenario === 'gate') {
        // Sine on/off at unrelated phases: the cleanest probe of gate clicks.
        audio.playMusic = () => undefined;
        clearInterval(timer);
        const voicing = { waves: ['sine'], bendMs: 0 };
        for (let i = 0; i < 12; i++) {
          setTimeout(() => sink.playTones([440 + i * 7], voicing), 200 + i * 143);
          setTimeout(() => sink.silence(), 200 + i * 143 + 71);
        }
      }
      if (scenario.startsWith('tone:')) {
        audio.playMusic = () => undefined;
        clearInterval(timer);
        sink.playTones(scenario.slice(5).split(',').map(Number));
      }
      if (scenario.startsWith('effect:')) {
        const names = scenario.slice(7).split('+');
        let at = 1500;
        for (const [index, name] of names.entries()) {
          const [id, rank = '5', gap = '2000'] = name.split('@');
          setTimeout(() => {
            mark(id);
            if (id === 'impact') {
              audio.playNoise(sounds.impact);
            } else {
              audio.play(sounds[id], Number(rank), 'capture');
            }
          }, at);
          at += Number(gap);
        }
      }
      await new Promise((done) => setTimeout(done, seconds * 1000));
      clearInterval(timer);
      await sink.close();
      const total = globalThis.captured.reduce((n, block) => n + block.length, 0);
      const samples = new Float32Array(total);
      let offset = 0;
      for (const block of globalThis.captured) {
        samples.set(block, offset);
        offset += block.length;
      }
      let binary = '';
      const bytes = new Uint8Array(samples.buffer);
      for (let i = 0; i < bytes.length; i += 32768)
        binary += String.fromCharCode(...bytes.subarray(i, i + 32768));
      return { rate: globalThis.captureRate, data: btoa(binary), log };
    },
    { scenario, seconds },
  );
  await browser.close();
  const raw = Buffer.from(result.data, 'base64');
  return {
    rate: result.rate,
    samples: new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4),
    log: result.log,
  };
}

export function wav(samples, rate) {
  const out = Buffer.alloc(44 + samples.length * 2);
  out.write('RIFF', 0);
  out.writeUInt32LE(36 + samples.length * 2, 4);
  out.write('WAVEfmt ', 8);
  out.writeUInt32LE(16, 16);
  out.writeUInt16LE(1, 20);
  out.writeUInt16LE(1, 22);
  out.writeUInt32LE(rate, 24);
  out.writeUInt32LE(rate * 2, 28);
  out.writeUInt16LE(2, 32);
  out.writeUInt16LE(16, 34);
  out.write('data', 36);
  out.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((s, i) =>
    out.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(s * 32767))), 44 + i * 2),
  );
  return out;
}

if (import.meta.url === 'file://' + process.argv[1]) {
  const [scenario, seconds, output] = process.argv.slice(2);
  const { rate, samples, log } = await capture(scenario, Number(seconds));
  await mkdir(dirname(output), { recursive: true });
  await writeFile(output, wav(samples, rate));
  await writeFile(output.replace(/\.wav$/, '.json'), JSON.stringify({ rate, log }));
  console.log(output, rate, samples.length);
}
server.close();
process.exit(0);
