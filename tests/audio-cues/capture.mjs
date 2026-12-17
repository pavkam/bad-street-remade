import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { cueFor, installUnreachableCues, speakerVoice, startCue } from '../adapters/audio-cue.mjs';

// The output encodes one call per token. Repeated tones and repeated silence survive.
export const hertzPerUnit = 1193181.6666666667 / 19517796;

export async function cueRecorder(root) {
  const module = (name) => import(pathToFileURL(resolve(root, 'dist', name)));

  installUnreachableCues(await module('audio/sound-cues.js'));
  const { BadstrGame } = await module('game.js');
  const { PlayerActor } = await module('actors/player/player.js');
  const { GameParameters } = await module('parameters.js');

  return function replay(cue, length, actions = {}) {
    let tick = 0;
    let calls = [];
    const speaker = {
      playTone(hz) {
        const pitch = Math.round(hz / hertzPerUnit);

        assert.equal(hz, pitch * hertzPerUnit, 'tone uses the accepted linear hertz scale');
        calls.push(`${speakerVoice(game.components.audio)}/${pitch}`);
      },
      playNoise(ms) {
        calls.push(`noise/${ms}`);
      },
      silence() {
        calls.push('-');
      },
    };
    const game = new BadstrGame(
      { sprites: new Map(), hud: new Map() },
      { clock: { readTick: () => tick }, speaker },
    );
    const actor = new PlayerActor(game.components, game.components.slots.items[0]);

    // Enter just after the title's timer installation, using the shipped startup track cursors.
    game.soundTimerActive = true;
    startCue(game.components.audio, cue);
    const ticks = [];

    for (tick = 1; tick <= length; tick++) {
      game.serviceSoundTimer();

      for (const action of actions[tick] ?? []) {
        if (typeof action === 'number') {
          actor.sound(cueFor(game.components.audio, action));
        } else if (action === 'extraLife') {
          const { score, session } = game.components;

          // The same recording drives both the current build and the archived original checkout.
          const current = session.award !== undefined;

          session.active.score = current ? 50_000 : [0, 0, 5];
          session.active.lives = 2;
          const addition = current ? 1 : { low: 1, middle: 0 };

          if (current) {
            assert.ok(session.award(addition));
          } else {
            assert.ok(score.addPackedBcdScore(addition, () => {}).bonusLife);
          }
        } else if (action === 'noise') {
          // The impact's noise, as the frame loop asks for it; an archived build asks its score player.
          if (game.components.audio.playNoiseBurst) {
            game.components.audio.playNoiseBurst(speaker);
          } else if (game.components.audio.soundEnabled) {
            speaker.playNoise(GameParameters.audio.impact.milliseconds);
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

export async function capture(root) {
  const replay = await cueRecorder(root);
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
