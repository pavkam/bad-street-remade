// The listening pack: every effect over the street theme, in the current build and an older one,
// rendered offline by the shipped synthesizer and browser sink in headless Chromium.
// usage: node tools/audio/pack.mjs <older dist folder> [out folder]
import { createServer } from 'node:http';
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
import { chromium } from 'playwright';

const root = resolve(import.meta.dirname, '../..');
const out = resolve(process.argv[3] ?? join(root, 'test-results/sfx'));
const dists = { before: resolve(process.argv[2]), after: join(root, 'dist') };

// Tempo options: copies of this build with another playback rate.
for (const bpm of [108, 112, 116, 128]) {
  const copy = join(out, 'tempo-builds', String(bpm));

  await rm(copy, { recursive: true, force: true });
  await cp(dists.after, copy, { recursive: true });
  const path = join(copy, 'parameters.js');
  const source = await readFile(path, 'utf8');
  const changed = source.replace(/PLAYBACK_BPM = \d+/, 'PLAYBACK_BPM = ' + bpm);

  if (!/PLAYBACK_BPM = \d+/.test(source)) {
    throw Error('No PLAYBACK_BPM in ' + path);
  }

  await writeFile(path, changed);
  dists['t' + bpm] = copy;
}

const server = createServer(async (request, response) => {
  const [, build, ...rest] = request.url.split('?')[0].split('/');

  if (!build) {
    response.writeHead(200, { 'content-type': 'text/html' });
    response.end('<!doctype html><title>pack</title>');

    return;
  }

  try {
    const body = await readFile(join(dists[build], ...rest));
    const type = extname(request.url) === '.js' ? 'text/javascript' : 'application/json';

    response.writeHead(200, { 'content-type': type });
    response.end(body);
  } catch {
    response.writeHead(404).end();
  }
});

await new Promise((done) => server.listen(0, '127.0.0.1', done));
const browser = await chromium.launch({ args: ['--disable-audio-output'] });
const page = await browser.newPage();

await page.goto('http://127.0.0.1:' + server.address().port + '/');

/** Render the theme with the named cues asked for at their times, in seconds. */
async function render(build, seconds, cues) {
  const data = await page.evaluate(
    async ({ build, seconds, cues }) => {
      const { browserAudioSink } = await import('/' + build + '/audio/browser-audio-sink.js');
      const { synthesizer } = await import('/' + build + '/audio/synthesizer.js');
      const { track } = await import('/' + build + '/audio/index.js');
      const sounds = await import('/' + build + '/sounds/index.js');
      const { GameParameters } = await import('/' + build + '/parameters.js');
      const rate = 48000;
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

      const sink = browserAudioSink();
      const audio = synthesizer(sink);

      await sink.activate();
      const theme = track(sounds.streetTheme.parts, { entersAfterMs: 32222 });

      audio.enqueue(theme, GameParameters.clock.musicRate);
      audio.playMusic();
      const tick = audio.timer(0);
      const stops = [];

      for (let ms = 8; ms < seconds * 1000 - 8; ms += 8) {
        stops.push([ms, graph.suspend(ms / 1000)]);
      }

      const rendering = graph.startRendering();
      let previous = 0;

      for (const [ms, stop] of stops) {
        await stop;

        for (const { id, at, held = 0, asks = [at] } of cues) {
          const starts = asks.some((ask) => previous < ask * 1000 && ms >= ask * 1000);
          // A held sound is asked for again about every audio tick.
          const repeats = held > 0 && ms > at * 1000 && ms < (at + held) * 1000 && ms % 56 < 8;

          if (id === 'impact' && starts) {
            audio.playNoise(sounds.impact);
          } else if (sounds[id] && (starts || repeats)) {
            if (audio.play.length > 2) {
              // A build from before the sounds mixed freely takes a priority.
              audio.play(sounds[id], 5, 'pack');
            } else {
              audio.play(sounds[id], 'pack');
            }
          } else if (held > 0 && previous < (at + held) * 1000 && ms >= (at + held) * 1000) {
            audio.stop(sounds[id]);
          }
        }

        tick(ms);
        previous = ms;
        await graph.resume();
      }

      const samples = (await rendering).getChannelData(0);

      await sink.close();
      let binary = '';
      const bytes = new Uint8Array(samples.buffer);

      for (let i = 0; i < bytes.length; i += 32768) {
        binary += String.fromCharCode(...bytes.subarray(i, i + 32768));
      }

      return btoa(binary);
    },
    { build, seconds, cues },
  );
  const raw = Buffer.from(data, 'base64');

  return new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4);
}

async function save(name, samples) {
  const bytes = Buffer.alloc(44 + samples.length * 2);

  bytes.write('RIFF', 0);
  bytes.writeUInt32LE(36 + samples.length * 2, 4);
  bytes.write('WAVEfmt ', 8);
  bytes.writeUInt32LE(16, 16);
  bytes.writeUInt16LE(1, 20);
  bytes.writeUInt16LE(1, 22);
  bytes.writeUInt32LE(48000, 24);
  bytes.writeUInt32LE(96000, 28);
  bytes.writeUInt16LE(2, 32);
  bytes.writeUInt16LE(16, 34);
  bytes.write('data', 36);
  bytes.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((v, i) =>
    bytes.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(v * 32767))), 44 + i * 2),
  );
  await writeFile(join(out, name), bytes);
}

const peakDb = (x) => 20 * Math.log10(x.reduce((m, v) => Math.max(m, Math.abs(v)), 1e-9));

/** Each row: clip name, what happens in the game, the cues of the old build and of the new one. */
const one = (id, held) => [{ id, at: 1.5, held }];
// The granny asks again with each turn of her purse, three times in all.
const turning = [{ id: 'grannyTurn', at: 1.5, asks: [1.5, 1.722, 1.944] }];
const rows = [
  ['kick', 'Spin kick and jump kick contact', one('knockback'), one('kick')],
  ['rising-low-blow', 'Rising low blow and turning knee contact', one('lowHit'), one('kick')],
  [
    'jump-kick',
    'Jump kick, take-off and contact',
    one('jump'),
    [...one('leap'), { id: 'kick', at: 1.8 }],
  ],
  ['punch', 'Punch', one('punch'), one('punch')],
  ['low-hit', 'Heavy punch', one('lowHit'), one('lowHit')],
  ['knockback', 'Being knocked back', one('knockback'), one('knockback')],
  [
    'headbutt',
    'Headbutt: grab, contact and shake',
    [
      { id: 'headbutt', at: 1.8 },
      { id: 'impact', at: 1.8 },
    ],
    [
      { id: 'grab', at: 1.5 },
      { id: 'headbutt', at: 1.8 },
      { id: 'impact', at: 1.8 },
    ],
  ],
  ['grab', 'Taking hold of an opponent', [], one('grab')],
  [
    'swing',
    'Swinging an opponent round, three turns',
    [],
    [1.5, 1.9, 2.3].map((at) => ({ id: 'swing', at })),
  ],
  [
    'overhead-throw',
    'Grab, hold overhead, throw',
    [
      { id: 'heldStrike', at: 1.5, held: 1.5 },
      { id: 'heldStrikeFinale', at: 3.05 },
    ],
    [
      { id: 'grab', at: 1.3 },
      { id: 'heldStrike', at: 1.5, held: 1.5 },
      { id: 'heldStrikeFinale', at: 3.05 },
    ],
  ],
  ['slam', 'Body slam and heavy knockdown landing', [], one('slam')],
  ['knee-drive', 'Knee drive', one('kneeDrive'), one('kneeDrive')],
  ['spinning-hit', 'Spinning hit', one('spinningHit'), one('spinningHit')],
  [
    'jump-landing',
    'Jump and landing',
    [
      { id: 'jump', at: 1.5 },
      { id: 'landing', at: 2.2 },
    ],
    [
      { id: 'jump', at: 1.5 },
      { id: 'landing', at: 2.2 },
    ],
  ],
  ['knockdown', 'Knockdown', one('knockdown'), one('knockdown')],
  ['knife-middle', "Thug's thrust", one('thugMiddleStrike'), one('thugMiddleStrike')],
  ['knife-outer', "Thug's outer cut", one('thugOuterStrike'), one('thugOuterStrike')],
  ['bulldog', "Bulldog's bark", one('bulldogAttack'), one('bulldogAttack')],
  ['blast', 'Bomb or crashing motorcycle', one('fuseImpact'), one('fuseImpact')],
  ['recovery', "Rider's engine", one('recovery'), one('recovery')],
  [
    'granny-turn',
    "Granny's purse turning (pitched score unchanged)",
    turning,
    turning,
  ],
  [
    'granny-purse',
    "Granny's flying purse (pitched score unchanged)",
    one('grannyProjectile'),
    one('grannyProjectile'),
  ],
  ['extra-life', 'Extra life', one('extraLife'), one('extraLife')],
  [
    'rapid-fire',
    'Stress: punches and kicks every 110 ms',
    Array.from({ length: 12 }, (_, i) => ({
      id: i % 2 ? 'knockback' : 'punch',
      at: 1.5 + i * 0.11,
    })),
    Array.from({ length: 12 }, (_, i) => ({ id: i % 2 ? 'kick' : 'punch', at: 1.5 + i * 0.11 })),
  ],
];

await mkdir(join(out, 'before'), { recursive: true });
await mkdir(join(out, 'after'), { recursive: true });
await mkdir(join(out, 'tempo'), { recursive: true });
const table = [];

for (const [name, what, before, after] of rows) {
  const a = await render('before', 5, before);
  const b = await render('after', 5, after);

  await save('before/' + name + '.wav', a);
  await save('after/' + name + '.wav', b);
  table.push(
    `| ${what} | [before](before/${name}.wav) ${peakDb(a).toFixed(1)} | [after](after/${name}.wav) ${peakDb(b).toFixed(1)} |`,
  );
}

for (const bpm of [108, 112, 116, 128]) {
  await save(`tempo/theme-${bpm}.wav`, await render('t' + bpm, 20, []));
}

await rm(join(out, 'tempo-builds'), { recursive: true });
await writeFile(
  join(out, 'index.md'),
  `# Sound listening pack

Each clip is five seconds of the street theme with the sound at 1.5 s. "Before" is the build this
branch started from, "after" is this branch. The number is the clip's peak in dBFS. Clips with no
effect before are the theme alone. Regenerate with \`node tools/audio/pack.mjs <old dist>\`.

| Move | Before | After |
| ---- | ------ | ----- |
${table.join('\n')}

## Tempo

The committed tempo is 112 BPM. The knob is \`PLAYBACK_BPM\` in \`src/parameters.ts\`.

- [108 BPM](tempo/theme-108.wav)
- [112 BPM, committed](tempo/theme-112.wav)
- [116 BPM](tempo/theme-116.wav)
- [128 BPM, the old tempo](tempo/theme-128.wav)
`,
);
await browser.close();
server.close();
console.log(table.join('\n'));
