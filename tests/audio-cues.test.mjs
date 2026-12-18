import { withRecordedSound } from './adapters/recorded/recorded-sound.mjs';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { Game } from '../dist/game/game.js';
import { track } from '../dist/audio/index.js';
import { extraLife } from '../dist/sounds/index.js';
import { priorityRanks } from './adapters/priority-ranks.mjs';
import {
  advanceStep,
  channelOfTrack,
  refreshed,
  soundsOf,
  startCue,
} from './adapters/audio-cue.mjs';
import { capture, cueRecorder, hertzPerUnit } from './audio-cues/capture.mjs';
import { captureOverlaps } from './audio-cues/overlaps.mjs';
import { playedPhrases, RECORDED_CATALOG, requestsAndPriorities } from './audio-cues/catalog.mjs';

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

test('all cue requests, interruptions, repeated calls and exact real-time pitch', async () => {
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
      ({ audio } = withRecordedSound(new Game()));
      startCue(audio, soundFor(cue));
      previous = cue;
    }

    advanceStep(audio);
    const channel = channelOfTrack(audio, track);

    // The inner voice of the held strike: the game does not play it, so there is nothing to compare.
    if (channel === undefined) {
      if (step % 2 === 0) {
        refreshed(audio);
      }

      continue;
    }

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

test('the sounds retain the phrases, lengths, instruments, requests and order of priority of the catalog', async () => {
  const phrases = await playedPhrases('.');

  assert.equal(phrases.length, RECORDED_CATALOG.patterns.length);
  assert.ok(phrases.every((beats) => beats.length > 0));

  // The recorded priorities are the original's numbers; only their order matters (priority-ranks.mjs).
  const ranked = (cues) => {
    const ranks = priorityRanks(cues.map(({ priority }) => priority));

    return cues.map(({ cue, requests }, index) => ({ cue, requests, priority: ranks[index] }));
  };

  assert.deepEqual(ranked(await requestsAndPriorities()), ranked(RECORDED_CATALOG.cues));
});

test('a mistuned or mistimed note and a coalesced repeated frequency fail the independent interval', async () => {
  const changedLife = (change) =>
    track(extraLife.voices.map((voice) => (composer) => Array.from(voice(composer), change)));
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
    const playTone = output.playTone.bind(output);
    let previous;

    output.playTone = (frequency) => {
      if (previous !== frequency) {
        playTone(frequency);
      }

      previous = frequency;
    };
  });

  assert.throws(() => compare(4, coalesced(4, 80)), /cue 4 tick 2/);
  assert.equal(4288 * hertzPerUnit, 262.1383575618203);
});

test('all ordered cue pairs retain timed requests through takeover, restoration and hotkeys', async () => {
  const expectedPairs = read('overlaps.tsv').trimEnd().split('\n');
  const actual = (await captureOverlaps('.')).trimEnd().split('\n');

  assert.equal(actual.length, 23 * 23);
  assert.equal(actual.length, expectedPairs.length);

  for (const [index, row] of expectedPairs.entries()) {
    const [lead, next] = row.split('\t');

    assert.equal(actual[index], row, `cue ${lead} interrupted by cue ${next}`);
  }
});

test('an extra life awarded in its own release tail stays quiet until a new effect takes over', async () => {
  const replay = await cueRecorder('.');
  const recorded = replay(4, 70, { 37: ['extraLife'], 62: [2] });

  assert.deepEqual(recorded.slice(0, 37), expected['4'].slice(0, 37));
  assert.deepEqual(recorded.slice(37, 62), Array(25).fill('-'));
  assert.deepEqual(recorded.slice(62), [
    '2/4816',
    '0/12832',
    '2/4872',
    '0/9152',
    '2/4768',
    '0/9152',
    '2/4632',
    '0/10992',
  ]);
});
