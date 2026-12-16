import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { ScorePlayer } from '../dist/game/audio/score-player.js';
import { PlayingPart } from '../dist/game/audio/playing-part.js';
import { GameComponents } from '../dist/game/components.js';
import { NOMINAL_TICKS_PER_SECOND } from '../dist/game/clock.js';
import score from '../dist/game/audio/compiled-score.js';
import { soundCue } from '../dist/game/audio/score.js';
import { SoundCueId } from '../dist/game/audio/sound-cues.js';
import { priorityRanks } from './adapters/priority-ranks.mjs';
import { startCue } from './adapters/audio-cue.mjs';
import { capture, cueRecorder, hertzPerUnit } from './audio-cues/capture.mjs';
import { captureOverlaps } from './audio-cues/overlaps.mjs';
import { catalog, nativePatchesFromArchive } from './audio-cues/catalog.mjs';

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

test('original half-steps retain pitch, note zero, gate, release and modulation', (t) => {
  let previous;
  let game;
  // A part keeps no note name; the recording does, so the name is taken from the event it starts.
  const notes = new WeakMap();
  const { startNote } = PlayingPart.prototype;

  t.mock.method(PlayingPart.prototype, 'startNote', function (event, lead) {
    notes.set(this, event.kind === 'tone' ? event.name : 'hold');
    startNote.call(this, event, lead);
  });

  for (const row of read('phrasing.tsv').trimEnd().split('\n')) {
    const [cue, track, step, ...originalState] = row.split('\t').map(Number);

    if (cue !== previous) {
      game = new GameComponents();
      // The notes the effects' voices were parked on.
      notes.set(game.audio.effects.arpeggio, 'C');
      notes.set(game.audio.effects.pulse, 'A');
      startCue(game.audio, cue);
      previous = cue;
    }

    game.audio.advanceStep();
    const part = [...Object.values(game.audio.music), ...Object.values(game.audio.effects)][track];

    const [note, target, pitch, gate, remaining, released, articulation] = originalState;
    const names = ['hold', 'C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

    assert.deepEqual(
      [
        notes.get(part) ?? 'hold',
        part.targetHz,
        part.frequencyHz,
        part.gateOpen,
        part.remainingSteps,
        part.legato,
      ],
      [
        names[note],
        target * hertzPerUnit,
        pitch * hertzPerUnit,
        gate === 1,
        remaining + Number(released === 0),
        articulation === 64,
      ],
      `cue ${cue} track ${track} step ${step}`,
    );

    if (step % 2 === 0) {
      game.audio.refreshSpeaker({ playTone() {}, silence() {} });
    }
  }
});

function withRankedPriorities(arrangement) {
  const ranks = priorityRanks(arrangement.cues.map(({ priority }) => priority));

  return {
    ...arrangement,
    cues: arrangement.cues.map((cue, index) => ({ ...cue, priority: ranks[index] })),
  };
}

test('score catalog retains all track assignments, phrase selections, instrument settings and action requests', async () => {
  const { instruments, ...arrangement } = JSON.parse(read('catalog.json'));

  // The recorded priorities are the original's numbers; only their order matters (priority-ranks.mjs).
  assert.deepEqual(withRankedPriorities(await catalog('.')), withRankedPriorities(arrangement));
  assert.deepEqual(score.instruments, nativePatchesFromArchive(instruments));
});

test('a mistuned or mistimed note and a coalesced repeated frequency fail the independent interval', async (t) => {
  const note = soundCue(SoundCueId.ExtraLife).phrases['upper-chime'][0];
  const { frequencyHz, steps } = note;

  try {
    note.frequencyHz *= 2;
    const mistuned = await capture('.');

    assert.throws(() => compare(4, mistuned[4]), /cue 4 tick 1/);
    note.frequencyHz = frequencyHz;
    note.steps = 48;
    const earlyRelease = await capture('.');

    assert.throws(() => compare(4, earlyRelease[4]), /cue 4 tick /);
  } finally {
    Object.assign(note, { frequencyHz, steps });
  }

  const mix = ScorePlayer.prototype.refreshSpeaker;
  const previous = new WeakMap();

  t.mock.method(ScorePlayer.prototype, 'refreshSpeaker', function (speaker) {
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
