import { withRecordedSound } from '../../adapters/recorded/recorded-sound.mjs';
import { ordinalOfTurn } from '../../adapters/session-probe.mjs'; // Serves actor-play.json: records actor behaviour in play as digests of entity records (via adapters/recorded-entity.mjs).
import { createHash } from 'node:crypto';
import { Game } from '../../../dist/game.js';
import { BrowserKeyboard } from '../../../dist/keyboard/browser-keyboard.js';
import { loadRuntimeArtwork } from '../../adapters/artwork.mjs';
import { recordedEntity } from '../../adapters/recorded/recorded-entity.mjs';
import { withSceneryDraws } from '../../adapters/recorded/dos-scenery-draws.mjs';
import { withFrozenStageCard } from '../../adapters/recorded/frozen-stage-card.mjs';
import { RECORDED_HALF } from '../../graphics.mjs';
import { withRecordedMenu } from '../../adapters/recorded/recorded-menu.mjs';

// Records, frame by frame, how the actors behave in whole games: a two-player game with
// alternating turns, deaths, respawns and continues, and a one-player stage with held attacks while
// the heading is opposite to the facing. It captures the state of every entity (position, action,
// facing, health, linked state) after each stage frame and every sound request, so the actor
// classes can be reorganised without changing a frame of play.
const artwork = loadRuntimeArtwork();

function lcg(seed) {
  let state = seed >>> 0;

  return (limit) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;

    return Math.floor((state / 2 ** 32) * limit);
  };
}

const FIELDS = [
  'role',
  'x',
  'y',
  'facing',
  'direction',
  'actionMode',
  'frameSelector',
  'health',
  'linkedSlot',
  'linkedState',
  'targetSlot',
  'side',
  'assetVariant',
  'animationFrame',
  'horizontalDelta',
  'timeout',
];

function entityRow(entity) {
  const recorded = recordedEntity(entity);

  return FIELDS.map((field) => {
    // A renamed or removed field would join as an empty value and still hash.
    if (!(field in recorded)) {
      throw new RangeError(`The recorded entity has no field ${field}`);
    }

    return recorded[field];
  }).join(',');
}

async function play(seed, onBoundary) {
  const completed = Symbol('scenario complete');
  const random = lcg(seed);
  const sounds = [];
  let tick = 0;
  const game = new Game(
    { artwork },
    {
      randomInteger: (limit) => random(limit),
      clock: {
        readTick: () => tick,
        async waitForNextTick() {
          return ++tick;
        },
      },
      keyboard: new BrowserKeyboard(),
      speaker: {
        playTone: (...args) => sounds.push(['tone', tick, ...args]),
        playNoise: ({ milliseconds }) => sounds.push(['noise', tick, milliseconds]),
        silence: () => sounds.push(['silence', tick]),
      },
      present() {
        if (tick > 400000) {
          throw new Error('scenario exceeded its tick budget');
        }
      },
      async waitMilliseconds() {},
      async yieldInput() {
        throw new Error('controller requested input outside the scenario');
      },
      onBoundary(name, current) {
        if (onBoundary(name, current)) {
          throw completed;
        }
      },
    },
  );

  withSceneryDraws(game);
  withFrozenStageCard(game);
  withRecordedMenu(game);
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
    const { session, slots } = game;

    if (name === 'menu.ready') {
      if (!openedPlayers) {
        game.keyboard.press('Digit2', '2');
        openedPlayers = true;
      } else {
        game.keyboard.press('Digit4', '4');
      }
    }

    if (name === 'stage.enter') {
      entries.push([ordinalOfTurn(session.turn), session.active.lives, session.alternate.lives]);

      return entries.length === 4;
    }

    if (name === 'stage.frame.after') {
      frames++;
      const attack = frames % 40 < 20;

      game.keyboard[attack ? 'press' : 'release']('Enter', '\r');
      game.keyboard[frames % 60 < 30 ? 'press' : 'release']('ArrowRight', '');

      if (frames % 90 === 45) {
        slots.player.health = 0;
      }

      rows.push(slots.items.map(entityRow).join('|'));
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
    const { slots } = game;

    if (name === 'menu.ready') {
      game.keyboard.press(
        pressed < stagePresses ? 'Digit1' : 'Digit4',
        pressed < stagePresses ? '1' : '4',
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
        const player = slots.player;
        const enemy = slots.items.find(
          (entity) => entity !== slots.player && entity.role !== undefined,
        );

        if (enemy) {
          enemy.x = (player.x + (player.facing === 0 ? 28 : 484)) % 512;
          enemy.y = player.y;
        }
      }

      // Turn the player round in the middle of a hold, so the heading it set is opposite to its
      // facing while the attack command is still held.
      if (frames % 25 === 12 && held.includes('Enter')) {
        const player = slots.player;

        player.facing = 1 - player.facing;
      }

      rows.push(slots.items.map(entityRow).join('|'));

      return frames === 900;
    }

    return false;
  });

  return summary(rows, sounds, {});
}

export async function captureActorPlay() {
  return {
    [RECORDED_HALF]: {
      twoPlayerAlternation: await twoPlayerAlternation(),
      ...Object.fromEntries(
        await Promise.all(
          [2, 4].map(async (presses) => [
            `heldAttacksAgainstFacingStage${presses + 1}`,
            await heldAttacksAgainstFacing(presses),
          ]),
        ),
      ),
    },
  };
}
