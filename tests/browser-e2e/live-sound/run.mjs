// Plays a scene of live-sound/page.mjs in a real browser at its own speed, and reads back what was heard.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../../', import.meta.url));

/** Bundles the page beside the game's build, in dist/. */
export function buildPage() {
  const built = spawnSync(
    process.execPath,
    ['tools/build/build-page.mjs', 'tests/browser-e2e/live-sound/page.mjs', 'dist/live-sound.js'],
    { cwd: root, encoding: 'utf8' },
  );

  if (built.status !== 0) {
    throw new Error(built.stderr);
  }
}

/** Below this level at its own nodes, a cue is not heard. */
export const HEARD = 0.01;

const SCENE_SECONDS = { granny: 40, grannyBrawl: 30, brawl: 30, spin: 30, jump: 25, showOff: 30 };

async function hold(page, codes, milliseconds) {
  for (const code of codes) {
    await page.keyboard.down(code);
  }

  await page.waitForTimeout(milliseconds);

  for (const code of codes.toReversed()) {
    await page.keyboard.up(code);
  }
}

/** What the player does in each scene, over and over. */
const PLAY = {
  granny: [[[], 500]],
  showOff: [[[], 500]],
  grannyBrawl: [
    [['ArrowUp', 'Enter'], 300],
    [[], 250],
    [['ArrowRight', 'Enter'], 300],
    [[], 250],
    [['ArrowLeft', 'Enter'], 300],
    [[], 250],
  ],
  brawl: [
    [['ArrowRight', 'Enter'], 300],
    [[], 150],
    [['ArrowLeft', 'Enter'], 300],
    [[], 150],
    [['ArrowDown', 'Enter'], 300],
    [[], 150],
  ],
  spin: [
    [['ArrowUp', 'Enter'], 2200],
    [[], 500],
  ],
  jump: [
    [['ArrowUp'], 150],
    [[], 500],
    [['ArrowRight', 'Enter'], 250],
    [['ArrowUp', 'ArrowRight'], 150],
    [[], 600],
    [['ArrowDown', 'Enter'], 250],
  ],
};

async function open(page, url, scene) {
  await page.goto(new URL(`dist/live-sound.html?scene=${scene}`, url).href);
  // The page hears no key before its game has started, and the bundle takes a moment to read.
  await page.waitForFunction(() => globalThis.liveSound?.game);
  await page.locator('#game').focus();
  // Any key unlocks the sound; this one does nothing else.
  await page.keyboard.press('KeyQ');
  await page.waitForFunction(() => globalThis.liveSound?.context?.state === 'running');
  await page.evaluate(() => globalThis.liveSound.ready);
  await page.waitForTimeout(4000);
  await page.keyboard.press('Digit3');
  await page.waitForFunction(() => globalThis.liveSound.playing, undefined, { timeout: 20000 });
}

/** Everything noted, with the recording of the mix from the moment the scene began. */
function collect(page, from) {
  return page.evaluate((start) => {
    const { requests, instances, stops, ticks, ducks, chunks, context } = globalThis.liveSound;
    const { oscillators, swings } = globalThis.liveSound;
    const heardChunks = chunks.filter(({ t }) => t >= start);
    const blocks = heardChunks.flatMap(({ held }) => held);
    const samples = new Int16Array(blocks.length * 128);
    let peak = 0;

    blocks.forEach((block, index) => {
      block.forEach((value, offset) => {
        peak = Math.max(peak, Math.abs(value));
        samples[index * 128 + offset] = Math.max(-1, Math.min(1, value)) * 32767;
      });
    });
    const bytes = new Uint8Array(samples.buffer);
    let text = '';

    for (let index = 0; index < bytes.length; index += 0x8000) {
      text += String.fromCharCode(...bytes.subarray(index, index + 0x8000));
    }

    const after = (list) => list.filter(({ at }) => at >= start);

    return {
      start,
      end: context.currentTime,
      rate: context.sampleRate,
      oscillators: { ...oscillators },
      swings,
      requests: after(requests),
      instances: after(instances).map(({ name, at, levels, ends }) => ({ name, at, levels, ends })),
      stops: after(stops),
      ticks: ticks.filter((at) => at >= start),
      ducks: ducks.filter(([at]) => at >= start),
      pcm: globalThis.btoa(text),
      peak,
    };
  }, from);
}

const now = (page) => page.evaluate(() => globalThis.liveSound.context.currentTime);

export async function playScene(page, url, scene, seconds = SCENE_SECONDS[scene]) {
  await open(page, url, scene);
  const from = await now(page);
  const end = Date.now() + seconds * 1000;

  while (Date.now() < end) {
    for (const [codes, milliseconds] of PLAY[scene]) {
      await hold(page, codes, milliseconds);
    }
  }

  // Let the last cues run out.
  await page.waitForTimeout(3500);

  return collect(page, from);
}

/** Every cue alone, once: how long and how loud each is with nothing over it. */
export async function playSolo(page, url, cues) {
  await open(page, url, 'solo');
  await page.waitForTimeout(1500);
  const from = await now(page);

  for (const name of cues) {
    const seconds = await page.evaluate((cue) => {
      const { game, sounds, instances } = globalThis.liveSound;

      if (cue === 'streetShake') {
        game.audio.playNoise(sounds.streetShake);
      } else {
        game.audio.play(sounds[cue], 'alone');
      }

      return instances.at(-1).source.buffer.duration;
    }, name);

    // A loop lasts as long as its lease. Then a pause, so that each is heard by itself.
    await page.waitForTimeout(name === 'fightCloud' ? 1200 : seconds * 1000 + 700);
  }

  return collect(page, from);
}

/**
 * How long a cue sounded, by its own signal, and how loud it got in the mix. Whatever ranks over a cue turns
 * its road down, which makes it quieter but no shorter.
 */
export function heard({ levels }) {
  const loud = levels.filter(([, rms]) => rms > HEARD);

  return {
    seconds: loud.length ? loud.at(-1)[0] - loud[0][0] : 0,
    peak: Math.max(0, ...levels.map(([, rms, road]) => rms * road)),
  };
}

/** A mono 16-bit WAV file of a scene's recording. */
export function wave({ pcm, rate }) {
  const data = Buffer.from(pcm, 'base64');
  const header = Buffer.alloc(44);

  header.write('RIFF', 0);
  header.writeUInt32LE(36 + data.length, 4);
  header.write('WAVEfmt ', 8);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(rate, 24);
  header.writeUInt32LE(rate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(data.length, 40);

  return Buffer.concat([header, data]);
}

/** A cue whose own signal is still this large on its last sample was cut, not faded: that clicks. */
const CUT_LEVEL = 0.02;

/**
 * How the cues ended: how many times one fell silent, and each time it was cut off while still loud. This
 * reads every cue's own signal. In the mix, the other voices take steps of their own at any moment.
 */
export function endings({ instances }) {
  const ends = instances.flatMap(({ name, ends }) => ends.map((end) => ({ name, ...end })));

  return { count: ends.length, cut: ends.filter(({ last }) => last > CUT_LEVEL) };
}
