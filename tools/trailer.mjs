// Make the film and the stills in docs/media: the shipped game with its real art, played by a bot. Every
// scene has fixed seeds, so a second run gives the same pictures. Build first, then run from the
// repository root:
//   node tools/trailer.mjs [output folder]
// It needs ImageMagick (magick), libwebp (img2webp), ffmpeg and Playwright's Chromium.
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, resolve } from 'node:path';
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import { chromium } from 'playwright';
import { PNG } from 'pngjs';
import artwork from '../dist/compiled-artwork.js';
import fontUrl from '../dist/compiled-font.js';
import { game as createGame } from '../dist/game/game.js';
import { isOffscreen, worldCoordinate } from '../dist/geometry.js';
import { cosmeticRandom } from '../dist/utils.js';
import { canvasFont } from '../dist/rendering/canvas-font.js';
import { SHIPPED_ROUTE } from '../dist/streets/shipped-streets.js';
import { StopRun } from '../dist/testing/stop-run.js';
import { STEP_MS } from '../dist/timing.js';
import { Facing } from '../dist/units/facing.js';

if (!GlobalFonts.register(Buffer.from(fontUrl.split(',')[1], 'base64'), 'Press Start 2P')) {
  throw new Error('Cannot load Press Start 2P');
}

const font = canvasFont(createCanvas(1, 1).getContext('2d'));

/** The film shows two pictures a turn, as a screen that draws between the turns does. */
export const PICTURES_PER_TURN = 2;
const PICTURE_MS = STEP_MS / PICTURES_PER_TURN;

/** The bot never loses his last teeth: a film of somebody lying down is a dull one. */
const LEAST_HEALTH = 3;

/** The winner types his name at this pace. */
const TURNS_PER_LETTER = 5;

/** The keys of the buttons a player holds. */
const KEYS = {
  up: ['ArrowUp'],
  down: ['ArrowDown'],
  left: ['ArrowLeft'],
  right: ['ArrowRight'],
  attack: ['Enter', '\r'],
};

/** The middle of the picture, in world units. */
const MIDDLE = 176;

/** Nobody the bot walks up to and hits. */
const LEFT_ALONE = new Set([
  'old-man',
  'cat-lady',
  'cat',
  'shorty',
  'bomb-drop',
  'bomb',
  'flying-heart',
  'brute-bubble',
  'exclamation-bubble',
  'nice-dog-bubble',
  'damn-kids-bubble',
  'good-kitty-bubble',
  'here-kitty-bubble',
  'girl-name-bubble',
  'granny-purse',
  'basketball',
  'banana',
  'brick-phone',
  'stiletto',
]);

/** How each blow is thrown: the distances it lands from, in world units, and the turns it is held. */
const BLOWS = {
  dustKick: { from: 56, to: 120, turns: 8 },
  jumpKick: { from: 36, to: 78, turns: 6 },
  kneeDrive: { from: 40, to: 78, turns: 34 },
  overheadThrow: { from: 40, to: 78, turns: 34 },
  piledriver: { from: 40, to: 78, turns: 16 },
  risingLowBlow: { from: 26, to: 52, turns: 6 },
  swingOpponent: { from: 40, to: 78, turns: 44 },
};
/** The biker is so fast that the kick has to start long before he is here. */
const KICK_AT_BIKER = { from: 90, to: 190, turns: 4 };
const PLAIN_BLOW = { from: 40, to: 78, turns: 6 };
const LOW_GRAB = { from: 30, to: 70, turns: 14 };

/** What does nothing to somebody, or does it to the player. */
const USELESS = {
  biker: ['forward', 'back', 'down'],
  'black-belt': ['punchCombo', 'piledriver', 'down'],
  bruiser: ['overheadThrow', 'piledriver'],
  bulldog: ['up', 'forward', 'back'],
  dribbler: ['headbutt'],
  gorilla: ['piledriver'],
};

/**
 * A bot that plays the brawler: it takes the game once a turn and answers the buttons to hold. It walks
 * up to the nearest opponent, faces him and draws a blow of the street by lot. The taste names the
 * directions it draws from, each as often as it likes that one.
 */
export function brawler(random, taste = ['up', 'forward', 'up', 'forward', 'back', 'down']) {
  let held = new Set();
  let turns = 0;

  function hold(count, ...buttons) {
    turns = count;
    held = new Set(buttons);
  }

  return (game) => {
    if (turns > 0) {
      turns--;

      return held;
    }

    const { player } = game.playfield.units;

    // A new press needs the button up first.
    if (held.has('attack')) {
      hold(2);

      return held;
    }

    const opponents = game.playfield.units
      .present()
      .map(({ state }) => ({ state, away: distance(player, state) }))
      .filter(
        ({ state }) =>
          state !== player &&
          state.health > 0 &&
          !LEFT_ALONE.has(state.role) &&
          !isOffscreen(state.x),
      )
      .sort((a, b) => Math.abs(a.away) - Math.abs(b.away));
    const nearest = opponents[0];

    if (!nearest) {
      // Somebody who left the picture comes back: meet him in the middle, not at the edge.
      const waits = opponentsAway(game) && player.seen.projectedX > MIDDLE + 20;

      hold(0, ...(waits ? ['left'] : ['right']));

      return held;
    }

    const { state, away } = nearest;
    const side = away < 0 ? 'left' : 'right';
    const other = away < 0 ? 'right' : 'left';
    const near = Math.abs(away);
    const facing = player.facing === Facing.Left ? 'left' : 'right';
    const useless = USELESS[state.role] ?? [];
    const choices = taste
      .map((direction) => ({ direction, ...blowOf(game.street.attacks, direction) }))
      .map((blow) =>
        state.role === 'biker' && blow.name === 'jumpKick' ? { ...blow, ...KICK_AT_BIKER } : blow,
      )
      .filter(({ direction, name }) => !useless.includes(direction) && !useless.includes(name));
    const {
      direction,
      from,
      to,
      turns: length,
    } = choices[random(choices.length)] ?? { direction: 'back', ...PLAIN_BLOW };

    if (near > to) {
      hold(1, side);
    } else if (near < from) {
      hold(3, other);
    } else if (facing !== side) {
      hold(0, side);
    } else {
      const aim = { up: 'up', down: 'down', forward: side, back: other }[direction];

      hold(length, aim, 'attack');
    }

    return held;
  };
}

/** Whether somebody to fight is outside the picture. */
function opponentsAway(game) {
  const { units } = game.playfield;

  return units
    .present()
    .some(({ state }) => state !== units.player && state.health > 0 && !LEFT_ALONE.has(state.role));
}

/** The name and the reach of the blow that a direction gives on a street. */
function blowOf(attacks, direction) {
  if (direction === 'down') {
    return { name: 'lowGrab', ...LOW_GRAB };
  }

  const { name } = attacks[direction];

  return { name, ...(BLOWS[name] ?? PLAIN_BLOW) };
}

/** How far to the right of the player somebody is, the short way round the street. */
function distance(player, { seen }) {
  const halfway = 256;

  return worldCoordinate(seen.projectedX - player.seen.projectedX + halfway) - halfway;
}

/** The buttons held at a turn: those of the last move that has begun. */
function held(moves, turn) {
  return moves.findLast(([from]) => from <= turn)?.slice(1) ?? [];
}

/** A clock that moves as the game waits for it, and lets the game draw between its turns. */
function filmClock(onPicture) {
  let now = 0;
  let picture = 0;

  return {
    readMilliseconds: () => now,
    waitUntil(deadline, refresh) {
      while (now < deadline) {
        const next = (picture + 1) * PICTURE_MS;

        // The picture that has been up since the last one was due.
        if (next <= deadline + 1e-6) {
          onPicture(picture * PICTURE_MS);
          picture++;
        }

        now = Math.min(next, deadline);

        if (now < deadline) {
          refresh?.(now);
        }
      }

      return Promise.resolve(now);
    },
    waitMilliseconds(milliseconds) {
      return milliseconds === 0
        ? Promise.reject(new Error('The game waits for a button that nobody lets go'))
        : this.waitUntil(now + milliseconds);
    },
  };
}

/**
 * Play one scene: a stage as the menu counts them, from one of its checkpoints. onTurn hears of every
 * turn on the street and stops the run by answering true. onPicture gets the pictures in film order.
 */
export async function play(scene, { onTurn, onPicture, onSound, resolution }) {
  const { stage = 1, checkpoint = 0, seed = 1, taste, moves, cards, setUp } = scene;
  const place = stage - 1;
  let latest;
  let turn = -1;
  const clock = filmClock((time) => {
    if (latest) {
      onPicture?.(latest, cards ? Math.floor(time / STEP_MS + 1e-6) : turn, time);
    }
  });
  const hear = (what, cue) =>
    onSound?.({ what, name: cue?.name, at: clock.readMilliseconds(), turn });
  const bot = brawler(cosmeticRandom(seed + 2), taste);

  const name = ['KeyS', 'KeyA', 'KeyM', 'Enter'];
  let pause = 0;

  function type(code) {
    game.keyboard.press(code, code === 'Enter' ? '\r' : code.slice(-1));
    game.keyboard.release(code);
  }

  function press(buttons) {
    const { keyboard } = game;
    const pressed = keyboard.heldButtons();

    for (const [button, [code, key]] of Object.entries(KEYS)) {
      if (buttons.has(button) && !pressed.has(button)) {
        keyboard.press(code, key ?? code);
      } else if (!buttons.has(button) && pressed.has(button)) {
        keyboard.release(code);
      }
    }
  }

  const game = createGame({
    artwork,
    font,
    clock,
    scoreStore: { read: () => [], write() {} },
    randomInteger: cosmeticRandom(seed),
    chatterInteger: cosmeticRandom(seed + 1),
    renderer: {
      get resolution() {
        return resolution?.(turn);
      },
      render(picture) {
        latest = picture;
      },
    },
    speaker: {
      activate: () => Promise.resolve(),
      close: () => Promise.resolve(),
      playTones() {},
      silence() {},
      play: (cue) => hear('play', cue),
      stop: (cue) => hear('stop', cue),
      stopAll: () => hear('stop'),
      playNoise: ({ cue }) => hear('play', cue),
    },
    onBoundary(boundary) {
      if (boundary === 'menu.ready' && cards !== 'menu') {
        type('Enter');
      }

      if (boundary === 'high-score.key' && name.length > 0) {
        pause = (pause + 1) % TURNS_PER_LETTER;

        if (pause === 0) {
          type(name.shift());
        }
      }

      if (
        boundary === 'frame.after' &&
        cards &&
        clock.readMilliseconds() >= scene.until * STEP_MS
      ) {
        throw new StopRun();
      }

      if (boundary === 'stage.setup' && turn < 0) {
        const { active } = game.session;

        active.streetIndex = SHIPPED_ROUTE[place];
        active.stageNumber = stage;
        active.checkpoint = checkpoint;
        setUp?.(game);
      }

      if (boundary === 'stage.frame.after') {
        turn++;
        const { player } = game.playfield.units;

        if (player.health > 0 && player.health < LEAST_HEALTH) {
          player.health = LEAST_HEALTH;
        }

        if (onTurn?.(game, turn) === true) {
          throw new StopRun();
        }

        press(moves ? new Set(held(moves, turn)) : bot(game));
      }
    },
  });

  try {
    await game.run();
  } catch (error) {
    if (!(error instanceof StopRun)) {
      throw error;
    }
  }

  return game;
}

/** What the film and the stills are cut from: a stage as the menu counts them, played from fixed seeds. */
const PIZZA_BLOCK = { stage: 1, seed: 2 };
const ZOO = { stage: 2, seed: 2 };
const LAUNDROMAT = { stage: 3, seed: 1 };
const DOCKS = { stage: 4, seed: 4 };
const BANK_ROW = { stage: 6, checkpoint: 1, seed: 1 };
const RITZ = { stage: 7, seed: 2 };
const STRIP = { stage: 8, checkpoint: 1, seed: 1 };
const FAIR = { stage: 10, seed: 1 };
const BINGO_AVENUE = { stage: 12, checkpoint: 1, seed: 1 };
const BRIDGE = { stage: 13, seed: 2 };
/** The motorcycle runs him down. He gets up, and his leg is out when it comes back. */
const MOTORCYCLE = {
  stage: 13,
  checkpoint: 1,
  seed: 1,
  moves: [[0, 'right'], [60, 'left'], [62], [87, 'up', 'attack'], [90]],
};
const PLAZA = { stage: 14, checkpoint: 1, seed: 3 };
const MENU = { cards: 'menu', until: 60 };
/** The last street is cleared: the cup, then the table takes a name. */
const FINALE = {
  cards: 'finale',
  until: 260,
  stage: 14,
  setUp({ session, hud }) {
    session.active.stage = 'cleared';
    session.active.score = 47350;
    hud.showPlayer({ stage: session.active.stageNumber });
  },
};

/** The film: a scene, its first turn and how many turns of it are shown. */
const FILM = [
  [MENU, 4, 28],
  [PIZZA_BLOCK, 234, 48],
  [ZOO, 1031, 47],
  [LAUNDROMAT, 1160, 60],
  [DOCKS, 383, 46],
  [BINGO_AVENUE, 21, 46],
  [BANK_ROW, 460, 34],
  [STRIP, 234, 56],
  [MOTORCYCLE, 49, 55],
  [RITZ, 1352, 40],
  [FAIR, 904, 42],
  [BRIDGE, 420, 46],
  [PLAZA, 221, 40],
  [FINALE, 62, 32],
  [FINALE, 153, 48],
];

/** The stills: a scene, the turn and the name of the file. */
const STILLS = [
  [MENU, 10, 'menu'],
  [PIZZA_BLOCK, 244, 'granny'],
  [ZOO, 1064, 'old-man'],
  [DOCKS, 396, 'fight-cloud'],
  [FAIR, 930, 'gorilla'],
  [BINGO_AVENUE, 43, 'cat'],
  [BRIDGE, 439, 'dribbler'],
  [FINALE, 200, 'high-scores'],
];

const FILM_SIZE = { width: 640, height: 480 };
const STILL_SIZE = { width: 960, height: 720 };
/** What the game draws on while nobody watches. */
const UNSEEN = { width: 8, height: 6 };
/** The loop for the page shows every second picture, one a turn. */
const LOOP_EVERY = 2;
const LOOP_QUALITY = 58;

function save(file, picture) {
  const { width, height } = picture;
  const png = new PNG({ width, height });

  png.data.set(picture.rgbaBytes());
  writeFileSync(file, PNG.sync.write(png));
}

/** Record the pictures of a cut from a number on, and what is heard with them, in film time. */
async function shoot([scene, from, turns], first, folder) {
  const count = turns * PICTURES_PER_TURN;
  const sounds = [{ what: 'stop', at: first * PICTURE_MS }];
  let taken = 0;
  let began;

  await play(scene, {
    resolution: (turn) => (scene.cards || turn >= from - 2 ? FILM_SIZE : UNSEEN),
    onPicture(picture, turn, time) {
      if (turn >= from && taken < count) {
        began ??= time;
        save(join(folder, frameName(first + taken)), picture);
        taken++;
      }
    },
    onSound({ what, name, at }) {
      if (began !== undefined && at - began < count * PICTURE_MS) {
        sounds.push({ what, name, at: first * PICTURE_MS + at - began });
      }
    },
    onTurn: () => taken === count,
  });

  if (taken !== count) {
    throw new Error(`Stage ${String(scene.stage)} ended after ${String(taken)} pictures`);
  }

  return sounds;
}

const frameName = (index) => `${String(index).padStart(5, '0')}.png`;

async function still([scene, at, name], folder) {
  const file = join(folder, `${name}.png`);
  let shown = false;

  await play(
    { ...scene, until: at + 2 },
    {
      resolution: (turn) => (scene.cards || turn >= at - 2 ? STILL_SIZE : UNSEEN),
      onPicture(picture, turn) {
        if (turn === at && !shown) {
          shown = true;
          save(file, picture);
        }
      },
      onTurn: () => shown,
    },
  );
  execFileSync('magick', [file, '-strip', '-define', 'png:compression-level=9', file]);
  console.log(`Wrote ${file}`);
}

/**
 * Play the theme under the whole film and every sound of the fights where it is heard, through the game's
 * own synthesizer and mixer in Chromium. Answers a WAV file.
 */
async function soundtrack(sounds, seconds) {
  const root = resolve(import.meta.dirname, '../dist');
  const server = createServer(async (request, response) => {
    if (request.url === '/') {
      response
        .writeHead(200, { 'content-type': 'text/html' })
        .end('<!doctype html><title>film</title>');

      return;
    }

    try {
      const body = await readFile(join(root, request.url));
      const type = extname(request.url) === '.js' ? 'text/javascript' : 'application/octet-stream';

      response.writeHead(200, { 'content-type': type }).end(body);
    } catch {
      response.writeHead(404).end();
    }
  });

  await new Promise((listening) => {
    server.listen(0, '127.0.0.1', listening);
  });
  const browser = await chromium.launch();

  try {
    const page = await browser.newPage();

    await page.goto(`http://127.0.0.1:${String(server.address().port)}/`);
    const samples = await page.evaluate(mix, { sounds, seconds, stepMs: PICTURE_MS });

    return wave(Buffer.from(samples, 'base64'));
  } finally {
    await browser.close();
    server.close();
  }
}

/** Runs in the page: the mix of the film as base64 of 16-bit samples. */
async function mix({ sounds, seconds, stepMs }) {
  const rate = 48000;
  const context = new globalThis.OfflineAudioContext(1, Math.ceil(seconds * rate), rate);
  const resume = context.resume.bind(context);

  // The sink opens a live context and starts it. This one is started when everything is in place.
  globalThis.AudioContext = function AudioContext() {
    return context;
  };

  context.resume = () => Promise.resolve();

  const load = (path) => import(path);
  const { browserAudioSink } = await load('/audio/browser-audio-sink.js');
  const { synthesizer } = await load('/audio/synthesizer.js');
  const { GameParameters } = await load('/parameters.js');
  const { default: recordings } = await load('/compiled-sounds.js');
  const effects = await load('/sounds/index.js');
  const cues = new Map(
    Object.values(effects)
      .map((sound) => sound.cue ?? sound)
      .map((cue) => [cue.name, cue]),
  );
  const sink = browserAudioSink(recordings);
  const music = synthesizer(sink);

  await sink.activate();
  music.enqueue(effects.streetTheme, GameParameters.clock.musicRate);
  music.playMusic();
  const tick = music.timer(0);
  let next = 0;

  function advance(time) {
    tick(time);

    for (; next < sounds.length && sounds[next].at <= time; next++) {
      const { what, name } = sounds[next];

      if (what === 'play') {
        sink.play(cues.get(name));
      } else if (name) {
        sink.stop(cues.get(name));
      } else {
        sink.stopAll();
      }
    }
  }

  for (let time = stepMs; time < seconds * 1000; time += stepMs) {
    void context.suspend(time / 1000).then(() => {
      advance(time);

      return resume();
    });
  }

  advance(0);
  const mixed = (await context.startRendering()).getChannelData(0);
  const bytes = new Uint8Array(Int16Array.from(mixed, (value) => value * 32767).buffer);
  let text = '';

  for (let at = 0; at < bytes.length; at += 32768) {
    text += String.fromCharCode(...bytes.subarray(at, at + 32768));
  }

  return globalThis.btoa(text);
}

/** A mono 16-bit WAV file at 48 kHz. */
function wave(samples) {
  const header = Buffer.alloc(44);

  header.write('RIFF', 0);
  header.writeUInt32LE(36 + samples.length, 4);
  header.write('WAVEfmt ', 8);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(48000, 24);
  header.writeUInt32LE(96000, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(samples.length, 40);

  return Buffer.concat([header, samples]);
}

async function film(folder, work) {
  const sounds = [];
  let count = 0;

  for (const cut of FILM) {
    sounds.push(...(await shoot(cut, count, work)));
    count += cut[2] * PICTURES_PER_TURN;
  }

  const seconds = (count * PICTURE_MS) / 1000;
  const audio = join(work, 'sound.wav');
  const loop = join(folder, 'trailer.webp');
  const video = join(folder, 'trailer.mp4');

  writeFileSync(audio, await soundtrack(sounds, seconds));
  execFileSync('img2webp', [
    ...['-loop', '0', '-kmin', '0', '-lossy', '-q', String(LOOP_QUALITY), '-m', '4'],
    ...Array.from({ length: Math.ceil(count / LOOP_EVERY) }, (_, index) => [
      // Whole milliseconds that keep pace with the film.
      ...['-d', String(loopTime(index + 1) - loopTime(index))],
      join(work, frameName(index * LOOP_EVERY)),
    ]).flat(),
    ...['-o', loop],
  ]);
  // Twice the size keeps the edges of the pixels sharp in a video, which stores color at half size.
  execFileSync('ffmpeg', [
    ...['-y', '-v', 'error', '-framerate', String(1000 / PICTURE_MS)],
    ...['-i', join(work, '%05d.png'), '-i', audio],
    ...[
      '-vf',
      'scale=iw*2:-1:flags=neighbor',
      '-af',
      `volume=3dB,afade=out:st=${String(seconds - 1.5)}:d=1.5`,
    ],
    ...['-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-pix_fmt', 'yuv420p'],
    ...['-c:a', 'aac', '-b:a', '160k', '-ac', '2', '-movflags', '+faststart', video],
  ]);
  console.log(`Wrote ${loop} and ${video}: ${seconds.toFixed(1)} seconds`);
}

const loopTime = (index) => Math.round(index * LOOP_EVERY * PICTURE_MS);

if (process.argv[1] === import.meta.filename) {
  const folder = process.argv[2] ?? 'docs/media';
  const work = mkdtempSync(join(tmpdir(), 'trailer-'));

  mkdirSync(folder, { recursive: true });

  try {
    for (const entry of STILLS) {
      await still(entry, folder);
    }

    await film(folder, work);
  } finally {
    rmSync(work, { recursive: true });
  }
}
