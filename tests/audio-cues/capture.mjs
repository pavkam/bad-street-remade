import { withRecordedSound } from '../adapters/recorded/recorded-sound.mjs';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { soundsOf, speakerVoice, startCue } from '../adapters/audio-cue.mjs';
import { priorityOf } from '../adapters/recorded/cue-numbers.mjs';

// The output encodes one call per token. Repeated tones and repeated silence survive.
export const hertzPerUnit = 1193181.6666666667 / 19517796;

/**
 * Replays a cue by its selector; `replaced` gives other sounds for some selectors. The game has the sound
 * of the recordings, unless `prepare` leaves it its own.
 */
export async function cueRecorder(root, replaced = {}, prepare = withRecordedSound) {
  const module = (name) => import(pathToFileURL(resolve(root, 'dist', name)));

  const shipped = await soundsOf(root);
  const soundFor = (selector) => replaced[selector] ?? shipped(selector);
  // The game moved into a folder of its own on 2026-12-17.
  const { Game } = await module('game/game.js').catch(() => module('game.js'));
  const { PlayerUnit } = await module('units/player/player.js');
  const { impact } = await module('sounds/impact.js');
  // Only builds that supplied a browser keyboard through the host need one here.
  const { BrowserKeyboard } = await module('keyboard/browser-keyboard.js').catch(() => ({}));

  return function replay(cue, length, actions = {}) {
    let tick = 0;
    let calls = [];
    const speaker = {
      playTones([hz]) {
        const pitch = Math.round(hz / hertzPerUnit);

        assert.equal(hz, pitch * hertzPerUnit, 'tone uses the accepted linear hertz scale');
        calls.push(`${speakerVoice(game.audio)}/${pitch}`);
      },
      playNoise({ milliseconds }) {
        calls.push(`noise/${milliseconds}`);
      },
      silence() {
        calls.push('-');
      },
    };
    const game = new Game(
      { artwork: { sprites: new Map(), hud: new Map() } },
      {
        clock: { readTick: () => tick },
        speaker,
        keyboard: BrowserKeyboard && new BrowserKeyboard(),
      },
    );
    const actor = new PlayerUnit(game, game.slots.items[0]);

    // Enter just after the title's timer installation, using the shipped startup track cursors.
    game.startSoundTimer();
    prepare(game);
    startCue(game.audio, soundFor(cue));
    const ticks = [];

    for (tick = 1; tick <= length; tick++) {
      game.serviceSoundTimer();

      for (const action of actions[tick] ?? []) {
        if (typeof action === 'number') {
          actor.sound(soundFor(action), priorityOf(soundFor(action)), 'a recorded request');
        } else if (action === 'extraLife') {
          const { session } = game;

          session.active.score = 50_000;
          session.active.lives = 2;
          assert.ok(session.award(1));
        } else if (action === 'noise') {
          // The impact's noise, as the frame loop asks for it.
          if (game.audio.soundEnabled) {
            game.audio.playNoise(impact);
          }
        } else {
          game.keyboard.press(action);
          game.pollKey();
          game.keyboard.release(action);
        }
      }

      ticks.push(calls.join(',') || '.');
      calls = [];
    }

    return ticks;
  };
}

export async function capture(root, replaced) {
  const replay = await cueRecorder(root, replaced);
  const result = {};

  for (let cue = 1; cue <= 23; cue++) {
    result[cue] = replay(cue, cue === 1 ? 900 : cue === 20 ? 180 : 80);
  }

  result.interrupt = replay(1, 150, {
    20: [11],
    // The request 139 had the no-restart flag of the original (128 + 11); the flag changed nothing, since a
    // request for the cue already playing is ignored anyway (equal priority), so it is sent as 11.
    21: [6, 11],
    23: [20],
    27: [2],
    28: [23],
    32: ['noise'],
    35: ['F1'],
    40: ['noise'],
    45: ['F1'],
    100: ['F2'],
    110: [3],
    125: ['F2'],
  });

  return result;
}

export function serialize(rows) {
  return `${Object.entries(rows)
    .map(([name, events]) => [name, ...events].join('\t'))
    .join('\n')}\n`;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.stdout.write(serialize(await capture(process.argv[2])));
}
