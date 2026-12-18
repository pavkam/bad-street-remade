import { withRecordedSound } from '../adapters/recorded/recorded-sound.mjs';
import { soundsOf, speakerVoice, startCue } from '../adapters/audio-cue.mjs';
import { priorityOf } from '../adapters/recorded/cue-numbers.mjs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

// Same input tape on the accepted pre-migration game and on the candidate.
// Explicit selections include the otherwise unrequested archive cues. Unit
// requests exercise priority, and polling drives the actual timer and hotkeys.
export async function captureOverlaps(root) {
  const module = (name) => import(pathToFileURL(resolve(root, 'dist', name)));

  const soundFor = await soundsOf(root);
  // The game moved into a folder of its own on 2026-12-17.
  const { Game } = await module('game/game.js').catch(() => module('game.js'));
  const { PlayerUnit } = await module('units/player/player.js');
  // Only builds that supplied a browser keyboard through the host need one here.
  const { BrowserKeyboard } = await module('keyboard/browser-keyboard.js').catch(() => ({}));
  const rows = [];

  for (let lead = 1; lead <= 23; lead++) {
    for (let next = 1; next <= 23; next++) {
      let tick = 0;
      const hash = createHash('sha256');
      const speaker = {
        playTones([frequency]) {
          hash.update(JSON.stringify([tick, speakerVoice(game.audio), frequency]));
        },
        playNoise() {
          throw new Error('The overlapping cues do not request impact noise');
        },
        silence() {
          hash.update(`s${tick}`);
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
      const audio = game.audio;
      const actor = new PlayerUnit(game, game.slots.items[0]);

      game.startSoundTimer();
      withRecordedSound(game);
      startCue(audio, soundFor(1));

      for (tick = 1; tick <= 210; tick++) {
        if (tick === 7 || tick === 61 || tick === 13 || tick === 65) {
          startCue(audio, soundFor(tick === 7 || tick === 61 ? lead : next), soundFor(0));
        }

        if (tick === 17 || tick === 69) {
          actor.sound(soundFor(lead), priorityOf(soundFor(lead)), 'a recorded request');
        }

        if (tick === 19 || tick === 90) {
          startCue(audio, soundFor(1));
        }

        if (tick === 100 || tick === 109) {
          game.keyboard.press('F2');
        }

        if (tick === 110 || tick === 120) {
          game.keyboard.press('F1');
        }

        game.pollKey();
      }

      rows.push(`${lead}\t${next}\t${hash.digest('base64')}`);
    }
  }

  return `${rows.join('\n')}\n`;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.stdout.write(await captureOverlaps(process.argv[2]));
}
