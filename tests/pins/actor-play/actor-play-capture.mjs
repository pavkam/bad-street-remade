import assert from 'node:assert/strict';
import { font } from '../../adapters/node-font.mjs';
import { withRecordedSound } from '../../adapters/recorded/recorded-sound.mjs';
// Serves actor-play.json: how the units behave in whole games, as digests of their records (unitRecord).
import { createHash } from 'node:crypto';
import { game as createGame } from '../../../dist/game/game.js';
import { loadRuntimeArtwork } from '../../adapters/artwork.mjs';
import { unitRecord } from '../../adapters/unit-record.mjs';
import { namesOf, othersOf, statesOf } from '../../adapters/street-units.mjs';

// Records, frame by frame, how the actors behave in whole games: a two-player game with
// alternating turns, deaths, respawns and continues, and a one-player stage with held attacks while
// the heading is opposite to the facing. It captures the record of everyone in the street after each
// stage frame, in the order they came in, and every sound request.
const artwork = loadRuntimeArtwork();

function lcg(seed) {
  let state = seed >>> 0;

  return (limit) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;

    return Math.floor((state / 2 ** 32) * limit);
  };
}

/** Everyone in the street, in the order they came in, as one line. */
function streetRow(game) {
  // This recording numbers arrivals across the entire game, including restarts.
  const name = namesOf(game.playfield.units, game);

  return statesOf(game)
    .map((state) => JSON.stringify(unitRecord(state, name)))
    .join('|');
}

async function play(seed, onBoundary) {
  const completed = Symbol('scenario complete');
  const random = lcg(seed);
  const sounds = [];
  let tick = 0;
  const game = createGame({
    artwork,
    font,
    randomInteger: (limit) => random(limit),
    clock: {
      async waitMilliseconds(ms) {
        assert.ok(ms > 0, 'unexpected input wait');
      },
      readTick: () => tick,
      async waitForNextTick() {
        return ++tick;
      },
    },
    speaker: {
      playTones: (args) => sounds.push(['tone', tick, ...args]),
      playNoise: ({ milliseconds }) => sounds.push(['noise', tick, milliseconds]),
      silence: () => sounds.push(['silence', tick]),
    },
    renderer: {
      render() {
        if (tick > 400000) {
          throw new Error('scenario exceeded its tick budget');
        }
      },
    },
    onBoundary(name, current) {
      if (onBoundary(name, current)) {
        throw completed;
      }
    },
  });

  // The sound is played as the recordings had it while the sound is worked on elsewhere.
  withRecordedSound(game);

  try {
    await game.run();
  } catch (error) {
    if (error !== completed) {
      throw error;
    }
  }

  return sounds;
}

function summary(rows, sounds, extra) {
  const hash = (parts) => {
    const digest = createHash('sha256');

    for (const part of parts) {
      digest.update(`${part}\n`);
    }

    return digest.digest('hex');
  };

  return {
    ...extra,
    frames: rows.length,
    frameDigest: hash(rows),
    frameSample: rows.slice(0, 2).concat(rows.slice(-2)),
    soundCount: sounds.length,
    soundDigest: hash(sounds.map((sound) => JSON.stringify(sound))),
  };
}

// Two players take alternate turns; each is killed in turn, so the game hands control back and
// forth, respawns each player's stage and ends when the third stage is entered.
async function twoPlayerAlternation() {
  const rows = [];
  const entries = [];
  let openedPlayers = false;
  let frames = 0;
  const sounds = await play(11, (name, game) => {
    const {
      session,
      playfield: { units },
    } = game;

    if (name === 'menu.ready') {
      if (!openedPlayers) {
        game.keyboard.press('Digit2', '2');
        openedPlayers = true;
      } else {
        game.keyboard.press('Digit3', '3');
      }
    }

    if (name === 'stage.enter') {
      entries.push([session.turn ?? null, session.active.lives, session.alternate.lives]);

      return entries.length === 4;
    }

    if (name === 'stage.frame.after') {
      frames++;
      const attack = frames % 40 < 20;

      game.keyboard[attack ? 'press' : 'release']('Enter', '\r');
      game.keyboard[frames % 60 < 30 ? 'press' : 'release']('ArrowRight', '');

      if (frames % 90 === 45) {
        units.player.health = 0;
      }

      rows.push(streetRow(game));
    }

    return false;
  });

  return summary(rows, sounds, { entries });
}

// One player holds attack and heading controls in every combination, including headings opposite to
// the facing, for several hundred frames of a stage.
async function heldAttacksAgainstFacing(stagePresses) {
  const rows = [];
  const keys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter'];
  const pattern = [
    ['ArrowRight'],
    ['ArrowUp', 'Enter'],
    ['ArrowRight', 'Enter'],
    ['ArrowLeft', 'Enter'],
    ['ArrowUp', 'Enter'],
    ['ArrowLeft'],
    ['ArrowLeft', 'Enter'],
    ['ArrowRight', 'Enter'],
    ['ArrowUp', 'ArrowLeft', 'Enter'],
    ['ArrowDown', 'Enter'],
    ['Enter'],
    ['ArrowUp', 'ArrowRight', 'Enter'],
    ['ArrowUp'],
    ['ArrowRight'],
  ];
  let pressed = 0;
  let frames = 0;
  const sounds = await play(23 + stagePresses, (name, game) => {
    const { units } = game.playfield;

    if (name === 'menu.ready') {
      game.keyboard.press(
        pressed < stagePresses ? 'Digit1' : 'Digit3',
        pressed < stagePresses ? '1' : '3',
      );
      pressed++;
    }

    if (name === 'stage.frame.after') {
      frames++;
      const held = pattern[Math.floor(frames / 25) % pattern.length];

      for (const key of keys) {
        game.keyboard[held.includes(key) ? 'press' : 'release'](key, key === 'Enter' ? '\r' : '');
      }

      // Bring a live enemy next to the player as an attack starts, so the attack lands and its hold
      // loops (which compare the held command) run.
      if (frames % 25 === 2 && held.includes('Enter')) {
        const { player } = units;
        // The one of the others who has been in the street longest.
        const [enemy] = othersOf(game);

        if (enemy) {
          enemy.x = (player.x + (player.facing === 0 ? 28 : 484)) % 512;
          enemy.y = player.y;
        }
      }

      // Turn the player round in the middle of a hold, so the heading it set is opposite to its
      // facing while the attack command is still held.
      if (frames % 25 === 12 && held.includes('Enter')) {
        const { player } = units;

        player.facing = 1 - player.facing;
      }

      rows.push(streetRow(game));

      return frames === 900;
    }

    return false;
  });

  return summary(rows, sounds, {});
}

export async function captureActorPlay() {
  return {
    twoPlayerAlternation: await twoPlayerAlternation(),
    ...Object.fromEntries(
      await Promise.all(
        [2, 4].map(async (presses) => [
          `heldAttacksAgainstFacingStage${presses + 1}`,
          await heldAttacksAgainstFacing(presses),
        ]),
      ),
    ),
  };
}
