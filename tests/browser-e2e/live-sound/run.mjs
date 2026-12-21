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
  await page.locator('#game').focus();
  await page.waitForTimeout(500);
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
    // A chunk is stamped with the time of its last block.
    const [first] = heardChunks;
    const pcmAt = first ? first.t - ((first.held.length - 1) * 128) / context.sampleRate : start;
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
      instances: after(instances).map(({ name, at, levels, released }) => ({
        name,
        at,
        released,
        levels,
      })),
      stops: after(stops),
      ticks: ticks.filter((at) => at >= start),
      ducks: ducks.filter(([at]) => at >= start),
      pcm: globalThis.btoa(text),
      pcmAt,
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
    await page.evaluate((cue) => {
      const { game, sounds } = globalThis.liveSound;

      if (cue === 'impact') {
        game.audio.playNoise(sounds.impact);
      } else {
        game.audio.play(sounds[cue], 'alone');
      }
    }, name);
    await page.waitForTimeout(name === 'heldStrike' ? 1200 : 3600);
  }

  return collect(page, from);
}

/** The first and last moment a cue was heard at its own nodes, and its loudest. */
export function heard({ levels }) {
  // A level is the cue's own, turned down by whatever its road is at.
  const mixed = levels.map(([at, rms, road]) => [at, rms * road]);
  const loud = mixed.filter(([, rms]) => rms > HEARD);

  return {
    from: loud[0]?.[0],
    to: loud.at(-1)?.[0],
    seconds: loud.length ? loud.at(-1)[0] - loud[0][0] : 0,
    peak: Math.max(0, ...mixed.map(([, rms]) => rms)),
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

/** How long after its request a cue's end can still reach the output: the fade and the limiter's look-ahead. */
const CUT_SECONDS = 0.035;
/** The stretch before a cut that it is compared with. */
const BEFORE_SECONDS = 0.06;
/** A step this small cannot be heard, however quiet its surroundings. */
const QUIET_STEP = 0.05;

/**
 * The cuts that click: each moment a cue was stopped or let go, where the largest step between two
 * samples right after it is more than twice as large as any just before it. Moments where another cue
 * starts are left out, as its attack is a step of its own.
 */
export function clicks({ pcm, pcmAt, rate, instances, stops }) {
  const data = Buffer.from(pcm, 'base64');
  const sample = (index) => data.readInt16LE(index * 2) / 32768;
  const largestStep = (from, to) => {
    let most = 0;
    const first = Math.max(1, Math.round((from - pcmAt) * rate));
    const last = Math.min(data.length / 2, Math.round((to - pcmAt) * rate));

    for (let index = first; index < last; index++) {
      most = Math.max(most, Math.abs(sample(index) - sample(index - 1)));
    }

    return most;
  };

  const cuts = [...instances.map(({ released }) => released), ...stops.map(({ at }) => at)].filter(
    (at) =>
      at !== undefined &&
      instances.every((other) => other.at < at - CUT_SECONDS || other.at > at + CUT_SECONDS),
  );

  return {
    checked: cuts.length,
    found: cuts
      .map((at) => ({
        at,
        before: largestStep(at - BEFORE_SECONDS, at),
        after: largestStep(at, at + CUT_SECONDS),
      }))
      .filter(({ before, after }) => after > Math.max(2 * before, QUIET_STEP)),
  };
}
