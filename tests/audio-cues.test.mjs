import { withRecordedSound } from './adapters/recorded/recorded-sound.mjs';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { game as createGame } from '../dist/game/game.js';
import { track } from '../dist/audio/index.js';
import { extraLife } from './adapters/pitched-scores.mjs';
import {
  advanceStep,
  channelOfTrack,
  refreshed,
  soundsOf,
  startCue,
} from './adapters/audio-cue.mjs';
import { capture, cueRecorder, hertzPerUnit } from './audio-cues/capture.mjs';
import { playedPhrases, RECORDED_CATALOG, requestsByCue } from './audio-cues/catalog.mjs';

const read = (name) => readFileSync(new URL(`./audio-cues/${name}`, import.meta.url), 'utf8');
const rows = (name) =>
  Object.fromEntries(
    read(name)
      .trimEnd()
      .split('\n')
      .map((line) => {
        const [key, ...tokens] = line.split('\t');

        return [key, tokens];
      }),
  );
const expected = rows('requests.tsv');
const original = rows('original.tsv');

function compare(cue, actual) {
  assert.equal(actual.length, expected[cue].length);

  for (const [index, token] of actual.entries()) {
    assert.equal(token, expected[cue][index], `cue ${cue} tick ${index + 1}`);
  }
}

test('every cue alone gives the recorded ticks and exact real-time pitch', async () => {
  const actual = await capture('.');

  assert.deepEqual(Object.keys(actual), Object.keys(expected));

  for (const [cue, events] of Object.entries(actual)) {
    compare(cue, events);
  }
});

test('every isolated tone selects the original voice and yields the recorded original PIT divisor', () => {
  assert.equal(Object.keys(original).length, 23);

  for (const [cue, events] of Object.entries(original)) {
    assert.equal(expected[cue].length, events.length);

    for (const [tick, event] of events.entries()) {
      const native = expected[cue][tick];

      if (native === '-') {
        assert.equal(event, '-');
      } else {
        const [voice, pitch] = native.split('/').map(Number);

        assert.equal(
          event,
          `${voice}/${Math.floor(19517796 / pitch)}`,
          `cue ${cue} tick ${tick + 1}`,
        );
      }
    }
  }
});

test('original half-steps retain pitch, note zero, release and modulation', async () => {
  const soundFor = await soundsOf('.');
  const names = [
    'hold',
    ...['C', 'CSharp', 'D', 'DSharp', 'E', 'F', 'FSharp', 'G', 'GSharp', 'A', 'ASharp', 'B'],
  ];
  // The rest of the held strike was a C too low to be heard.
  const writtenName = (sounds) => (sounds === 'rest' ? 'C' : (sounds.pitch ?? 'hold'));
  let previous;
  let audio;

  for (const row of read('phrasing.tsv').trimEnd().split('\n')) {
    const [cue, track, step, ...originalState] = row.split('\t').map(Number);

    if (cue !== previous) {
      ({ audio } = withRecordedSound(createGame()));
      startCue(audio, soundFor(cue));
      previous = cue;
    }

    advanceStep(audio);
    const channel = channelOfTrack(audio, track);

    const [note, target, pitch, gate, remaining, released, articulation] = originalState;

    assert.deepEqual(
      [
        writtenName(channel.sounds ?? 'hold'),
        channel.note,
        channel.pitch,
        channel.struck,
        channel.stepsLeft,
        channel.tied,
      ],
      [
        names[note],
        target,
        pitch,
        gate === 1,
        remaining + Number(released === 0),
        articulation === 64,
      ],
      `cue ${cue} track ${track} step ${step}`,
    );

    if (step % 2 === 0) {
      refreshed(audio);
    }
  }
});

test('the sounds retain the phrases, lengths, instruments and requests of the catalog', async () => {
  const phrases = await playedPhrases('.');

  assert.equal(phrases.length, RECORDED_CATALOG.patterns.length);
  assert.ok(phrases.every((beats) => beats.length > 0));

  assert.deepEqual(
    await requestsByCue(),
    RECORDED_CATALOG.cues.map(({ cue, requests }) => ({ cue, requests })),
  );
});

test('a mistuned or mistimed note and a coalesced repeated frequency fail the independent interval', async () => {
  const changedLife = (change) =>
    track(extraLife.parts.map((part) => () => Array.from(part(), change)));
  const mistuned = changedLife(({ sounds, ...beat }) => ({
    ...beat,
    sounds: { ...sounds, octave: sounds.octave + 1 },
  }));
  const mistimed = changedLife((beat) => ({ ...beat, steps: 48 }));

  await assert.rejects(
    async () => compare(4, (await capture('.', { 4: mistuned }))[4]),
    /cue 4 tick 1/,
  );
  await assert.rejects(
    async () => compare(4, (await capture('.', { 4: mistimed }))[4]),
    /cue 4 tick /,
  );

  const coalesced = await cueRecorder('.', {}, (game) => {
    const { output } = withRecordedSound(game).audio;
    const playTones = output.playTones.bind(output);
    let previous;

    output.playTones = ([frequency]) => {
      if (previous !== frequency) {
        playTones([frequency]);
      }

      previous = frequency;
    };
  });

  assert.throws(() => compare(4, coalesced(4, 80)), /cue 4 tick 2/);
  assert.equal(4288 * hertzPerUnit, 262.1383575618203);
});
