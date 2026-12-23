// The listening pack: every effect alone and over the street theme, and a busy fight, in this build and
// an older one. Both get the same requests. Rendered offline by each build's own synthesizer and
// browser sink in headless Chromium.
// usage: node tools/audio/pack.mjs <older dist folder> [out folder]
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
import { chromium } from 'playwright';
import { wav } from './wav.mjs';

const root = resolve(import.meta.dirname, '../..');
const out = resolve(process.argv[3] ?? join(root, 'test-results/sfx'));
const RATE = 48000;
const dists = { before: resolve(process.argv[2]), after: join(root, 'dist') };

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

/** Render the named cues asked for at their times, in seconds, over the theme or over silence. */
async function render(build, seconds, cues, music = true) {
  const data = await page.evaluate(
    async ({ build, seconds, cues, music }) => {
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

      // A build from before the effects were recordings has no such file, and needs none.
      const { default: recordings } = await import('/' + build + '/compiled-sounds.js').catch(
        () => ({}),
      );
      const sink = browserAudioSink(recordings);
      const audio = synthesizer(sink);

      await sink.activate();
      const theme = track(sounds.streetTheme.parts, { entersAfterMs: 32222 });

      if (music) {
        audio.enqueue(theme, GameParameters.clock.musicRate);
        audio.playMusic();
      }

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

          if (id === 'streetShake' && starts) {
            audio.playNoise(sounds.streetShake);
          } else if (sounds[id] && (starts || repeats)) {
            audio.play(sounds[id], 'pack');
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
    { build, seconds, cues, music },
  );
  const raw = Buffer.from(data, 'base64');

  return new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4);
}

const save = (name, samples) => writeFile(join(out, name), wav(samples, RATE));

const db = (value) => (20 * Math.log10(Math.max(value, 1e-9))).toFixed(1);
const peak = (x) => x.reduce((most, v) => Math.max(most, Math.abs(v)), 0);
/** The loudness of a clip from the first request on. */
function loudness(x) {
  const heard = x.subarray(AT * RATE);

  return Math.sqrt(heard.reduce((sum, v) => sum + v * v, 0) / heard.length);
}

/** When each clip's sound is asked for, in seconds. */
const AT = 1.5;
const one = (id) => [{ id, at: AT }];
const every = (id, from, apart, count) =>
  Array.from({ length: count }, (_, i) => ({ id, at: from + i * apart }));

/** Each cue as the game asks for it: the clip's name, what happens, the requests. */
const rows = [
  ['punch', 'Punch', one('punch')],
  ['heavy-punch', 'Heavy punch', one('heavyPunch')],
  ['kick', 'A kick lands', one('kick')],
  ['shove', 'Shove', one('shove')],
  ['headbutt', 'Headbutt', one('headbutt')],
  ['street-shake', 'The shake', one('streetShake')],
  ['grab', 'Taking hold', one('grab')],
  ['swing', 'Swinging someone, three turns', every('swing', AT, 0.4, 3)],
  [
    'fight-cloud',
    'Held overhead for a second and a half',
    [{ id: 'fightCloud', at: AT, held: 1.5 }],
  ],
  ['overhead-toss', 'The throw', one('overheadToss')],
  ['slam', 'Slam', one('slam')],
  ['knee-drive', 'Knee drive', one('kneeDrive')],
  ['player-hurt', 'The player hurt', one('playerHurt')],
  ['leap', 'Leap into a flying kick', one('leap')],
  ['jump', 'Jump', one('jump')],
  ['landing', 'Landing', one('landing')],
  ['player-down', 'The fall that ends a life', one('playerDown')],
  ['knife-thrust', "The thug's thrust", one('knifeThrust')],
  ['slash', "The thug's slash", one('slash')],
  ['bulldog-bark', 'Bark', one('bulldogBark')],
  ['explosion', 'Blast', one('explosion')],
  ['motorcycle-engine', 'The returning engine', one('motorcycleEngine')],
  // The granny asks again with each turn of her purse, three times in all.
  ['purse-spin', "Granny's purse turning", every('purseSpin', AT, 0.222, 3)],
  ['purse-throw', "Granny's flying purse", one('purseThrow')],
  ['extra-life', 'The award fanfare', one('extraLife')],
  ['cat-yowl', 'Yowl', one('catYowl')],
  ['cat-screech', 'Screech', one('catScreech')],
  ['cane', 'Cane', one('cane')],
  ['briefcase', 'Briefcase', one('briefcase')],
  ['phone-ring', 'Flying phone', one('phoneRing')],
  ['gum-pop', 'Bubble gum', one('gumPop')],
  ['pimp-whistle', 'Whistle', one('pimpWhistle')],
  ['handbag', 'Handbag', one('handbag')],
  ['shoe-whistle', 'Flying shoe', one('shoeWhistle')],
  ['slap-hit', 'Slap', one('slapHit')],
  ['ear-clap-hit', 'Ear clap', one('earClapHit')],
  ['uppercut-hit', 'Uppercut', one('uppercutHit')],
  ['dust-scuff', 'Dust kick', one('dustScuff')],
  ['gorilla-swing', "The gorilla's arm", one('gorillaSwing')],
  ['kitty-call', 'The cat lady calls', one('kittyCall')],
  ['player-spin', 'Spun round', one('playerSpin')],
  // A dog trotting past: he pushes off, and comes down five turns later.
  [
    'dog-paws',
    'A dog trots',
    [...every('dogClaws', AT, 0.5, 5), ...every('dogPaws', AT + 0.278, 0.5, 5)],
  ],
  ['dog-leap', 'The dog leaps', one('dogLeap')],
  ['banana-throw', 'The gorilla throws a banana', one('bananaThrow')],
  ['karate-punch', 'The Black Belt punches', every('karatePunch', AT, 0.222, 4)],
  ['belly-bump', 'The bruiser bumps', one('bellyBump')],
  ['ball-throw', 'The dribbler throws', one('ballThrow')],
  ['ball-bounce', 'The dribbler dribbles', every('ballBounce', AT, 0.444, 5)],
  ['coat-flap', 'Shorty opens his coat', one('coatFlap')],
];

/** Twenty seconds in which about every cue plays, most of them over others. */
const fight = [
  ...every('purseSpin', 1, 0.222, 9),
  ...every('punch', 1.5, 0.45, 12),
  ...every('kick', 1.7, 0.9, 8),
  ...every('slash', 2, 1.3, 9),
  ...every('shove', 2.4, 1.7, 8),
  { id: 'purseThrow', at: 3.2 },
  { id: 'jump', at: 4 },
  { id: 'landing', at: 4.7 },
  { id: 'grab', at: 7 },
  { id: 'fightCloud', at: 7.3, held: 2 },
  { id: 'overheadToss', at: 9.35 },
  { id: 'slam', at: 9.8 },
  { id: 'streetShake', at: 9.8 },
  ...every('swing', 10.6, 0.4, 5),
  ...every('kneeDrive', 13, 0.35, 5),
  { id: 'explosion', at: 14.5 },
  { id: 'streetShake', at: 14.5 },
  { id: 'jump', at: 15.4 },
  ...every('bulldogBark', 15.5, 0.6, 3),
  { id: 'extraLife', at: 16.6 },
  { id: 'playerDown', at: 17 },
];

await mkdir(join(out, 'before'), { recursive: true });
await mkdir(join(out, 'after'), { recursive: true });
const table = [];

for (const [name, what, cues, seconds = 5] of [
  ...rows,
  ['busy-fight', '**A busy fight**, 20 seconds', fight, 20],
]) {
  const cells = [];

  for (const music of [false, true]) {
    for (const build of ['before', 'after']) {
      const clip = `${build}/${name}${music ? '-over-theme' : ''}.wav`;
      const samples = await render(build, seconds, cues, music);

      await save(clip, samples);
      cells.push(`[${build}](${clip}) ${db(loudness(samples))} / ${db(peak(samples))}`);
    }
  }

  table.push(`| ${what} | ${cells.join(' | ')} |`);
}

await writeFile(
  join(out, 'clips.md'),
  `# Sound listening pack

The sound of each clip starts at 1.5 s. Both builds get the same requests at the same moments. The
numbers are the clip's loudness from there on and its peak, in dBFS.

| What happens | Alone, before | Alone, after | Over the theme, before | Over the theme, after |
| ------------ | ------------- | ------------ | ---------------------- | --------------------- |
${table.join('\n')}
`,
);
await browser.close();
server.close();
console.log(table.join('\n'));
