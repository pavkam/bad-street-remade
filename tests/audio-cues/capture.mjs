import { speaker as singleSpeaker } from '../adapters/recorded/speaker.mjs';
import { withRecordedSound } from '../adapters/recorded/recorded-sound.mjs';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { soundsOf, speakerVoice, startCue } from '../adapters/audio-cue.mjs';

// The output encodes one call per token. Repeated tones and repeated silence survive.
export const hertzPerUnit = 1193181.6666666667 / 19517796;

/**
 * Replays a cue by its selector; `replaced` gives other sounds for some selectors. The player has the sound
 * of the recordings, unless `prepare` leaves it its own.
 */
export async function cueRecorder(root, replaced = {}, prepare = withRecordedSound) {
  const shipped = await soundsOf(root);
  const soundFor = (selector) => replaced[selector] ?? shipped(selector);

  return function replay(cue, length) {
    let calls = [];
    const output = {
      playTones([hz]) {
        const pitch = Math.round(hz / hertzPerUnit);

        assert.equal(hz, pitch * hertzPerUnit, 'tone uses the accepted linear hertz scale');
        calls.push(`${speakerVoice(audio)}/${pitch}`);
      },
      silence() {
        calls.push('-');
      },
    };
    const audio = singleSpeaker(output);

    prepare({ audio });
    startCue(audio, soundFor(cue));

    return Array.from({ length }, () => {
      audio.tick();
      const tick = calls.join(',') || '.';

      calls = [];

      return tick;
    });
  };
}

export async function capture(root, replaced) {
  const replay = await cueRecorder(root, replaced);
  const result = {};

  for (let cue = 1; cue <= 23; cue++) {
    result[cue] = replay(cue, cue === 1 ? 900 : cue === 20 ? 180 : 80);
  }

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
