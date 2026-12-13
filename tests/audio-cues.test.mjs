import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { SpeakerMixer } from '../dist/game/audio/speaker.js';
import { GameComponents } from '../dist/game/components.js';
import { NOMINAL_TICKS_PER_SECOND } from '../dist/game/timing.js';
import { NOTE_PATTERNS } from '../dist/data/music.js';
import { capture, hertzPerUnit } from './audio-cues/capture.mjs';
import { catalog } from './audio-cues/catalog.mjs';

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
  assert.equal(NOMINAL_TICKS_PER_SECOND, 18);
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

test('original half-steps retain pitch, note zero, gate, release and modulation', () => {
  let previous;
  let game;

  for (const row of read('phrasing.tsv').trimEnd().split('\n')) {
    const [cue, track, step, ...originalState] = row.split('\t').map(Number);

    if (cue !== previous) {
      game = new GameComponents();
      game.audio.soundSequence = cue;
      previous = cue;
    }

    game.audio.advanceSoundSequencer();
    const t = game.audio.tracks[track];

    assert.deepEqual(
      [t.note, t.targetPitch, t.pitch, t.gate & 1, t.noteTicks, t.releaseTicks, t.noteFlags],
      originalState,
      `cue ${cue} track ${track} step ${step}`,
    );

    if (step % 2 === 0) {
      game.speaker.mixVirtualVoicesToSpeaker({ playTone() {}, silence() {} });
    }
  }
});

test('score catalog retains all track assignments, phrase selections, instrument settings and action requests', async () => {
  assert.deepEqual(await catalog('.'), JSON.parse(read('catalog.json')));
});

test('a mistuned or mistimed note and a coalesced repeated frequency fail the independent interval', async (t) => {
  const note = NOTE_PATTERNS[27][0]; // Extra life, first audible sustained note.
  const { octave, duration } = note;

  try {
    note.octave++;
    const mistuned = await capture('.');

    assert.throws(() => compare(4, mistuned[4]), /cue 4 tick 1/);
    note.octave = octave;
    note.duration = 7;
    const earlyRelease = await capture('.');

    assert.throws(() => compare(4, earlyRelease[4]), /cue 4 tick /);
  } finally {
    Object.assign(note, { octave, duration });
  }

  const mix = SpeakerMixer.prototype.mixVirtualVoicesToSpeaker;
  const previous = new WeakMap();

  t.mock.method(SpeakerMixer.prototype, 'mixVirtualVoicesToSpeaker', function (speaker) {
    return mix.call(this, {
      ...speaker,
      playTone: (frequency) => {
        if (previous.get(this) !== frequency) {
          speaker.playTone(frequency);
        }

        previous.set(this, frequency);
      },
    });
  });
  const coalesced = await capture('.');

  assert.throws(() => compare(4, coalesced[4]), /cue 4 tick 2/);
  assert.equal(4288 * hertzPerUnit, 262.1383575618203);
});
