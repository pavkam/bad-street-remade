import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { game as createGame } from '../dist/game/game.js';
import { SoundPriority } from '../dist/units/sound-priority.js';
import { extraLife, streetTheme } from '../dist/sounds/index.js';
import { heldStrike, knockdown } from './audio-cues/retired-cues/index.mjs';
import { soundsOf } from './adapters/audio-cue.mjs';
import { priorityOf, RECORDED_CUES } from './adapters/recorded/cue-numbers.mjs';
import { withRecordedSound, withSingleSpeaker } from './adapters/recorded/recorded-sound.mjs';
import { cueRecorder } from './audio-cues/capture.mjs';
import { recordedName } from './adapters/recorded/names.mjs';
import { withoutLeftovers } from './pins/sound-departures/sound-departures.mjs';

// Where the game's sound departs from the original on purpose (docs/evidence/compatibility.md, "Music and effects"). Everywhere
// else it is compared with the recordings, with these departures taken back (recorded/recorded-sound.mjs).

const THEME = 1;
const BLOWS = ['punch', 'headbutt', 'knockback'];
const COMPARED_TICKS = 80;
/** An effect that another cuts across after so many ticks. */
const CUT_SHORT_TICKS = 3;
/** Ticks of silence that only the theme's pause gives: the sound before it has ended. */
const FULL_SILENCE = 5;

const recorded = Object.fromEntries(
  readFileSync(new URL('./audio-cues/requests.tsv', import.meta.url), 'utf8')
    .trimEnd()
    .split('\n')
    .map((line) => line.split('\t'))
    .map(([cue, ...ticks]) => [cue, ticks]),
);
const asItIs = (game) => game;
const replay = await cueRecorder('.', {}, withSingleSpeaker);
const soundFor = await soundsOf('.');
const SHIPPED_EFFECTS = [...RECORDED_CUES.entries()].filter(
  ([selector, name]) => selector > THEME && !name.startsWith('unused-'),
);

for (const name of BLOWS) {
  test(`the ${name} is heard over the theme, as the original has it written`, () => {
    const selector = RECORDED_CUES.indexOf(name);
    const askedAt = 20;
    const ticks = replay(THEME, askedAt + COMPARED_TICKS, { [askedAt]: [selector] });
    const score = recorded[selector];
    const length = score.findIndex((_, tick) =>
      score.slice(tick, tick + FULL_SILENCE).every((asked) => asked === '-'),
    );

    assert.ok(length > 0);

    assert.deepEqual(ticks.slice(askedAt, askedAt + length), score.slice(0, length));

    const original = withRecordedSound(createGame());

    original.audio.playMusic();
    original.audio.play(soundFor(selector), SoundPriority.blow, 'a blow');
    assert.equal(original.audio.playing, streetTheme, 'in the original the theme goes on');
  });
}

test('the blows have the lowest priority of the effects, and are heard over the theme', () => {
  for (const [selector, name] of SHIPPED_EFFECTS) {
    const priority = priorityOf(soundFor(selector));

    if (BLOWS.includes(name)) {
      assert.equal(priority, SoundPriority.blow);
    } else {
      assert.ok(priority > SoundPriority.blow, `${name} still cuts across every blow`);
    }
  }
});

test('every effect sounds as recorded, without what a knockdown leaves', () => {
  for (const [name, { selector, dos, now }] of Object.entries(withoutLeftovers)) {
    const { length } = now.split(' ');

    assert.equal(recordedName(RECORDED_CUES[selector]), name);
    assert.equal(recorded[selector].slice(0, length).join(' '), dos, `${name}: the original`);
    assert.equal(replay(selector, length).join(' '), now, `${name}: the game`);
  }

  for (const [selector, name] of SHIPPED_EFFECTS) {
    if (name !== 'recovery') {
      const from = withoutLeftovers[recordedName(name)]?.now.split(' ').length ?? 0;

      assert.deepEqual(
        replay(selector, COMPARED_TICKS).slice(from),
        recorded[selector].slice(from, COMPARED_TICKS),
        `${name} is as recorded`,
      );
    }
  }
});

test('an effect sounds the same whatever was heard before it', () => {
  for (const [selector, name] of SHIPPED_EFFECTS) {
    const alone = heardAfter([], soundFor(selector));

    for (const [before, nameBefore] of SHIPPED_EFFECTS) {
      for (const ticks of [CUT_SHORT_TICKS, COMPARED_TICKS]) {
        assert.deepEqual(
          heardAfter([[soundFor(before), ticks]], soundFor(selector)),
          alone,
          `${name} after ${ticks} ticks of ${nameBefore}`,
        );
      }
    }
  }
});

/** What a game asks for in each tick of an effect, after so many ticks of each sound before it. */
function heardAfter(before, effect) {
  let asked;
  const { audio } = createGame({
    speaker: {
      playTones: (hertz) => (asked = hertz),
      playNoise() {},
      silence: () => (asked = undefined),
    },
  });

  const play = (sound, count) => {
    const heard = [];

    audio.playMusic();
    audio.play(sound, SoundPriority.blow, 'a test');

    for (let tick = 0; tick < count && audio.playing === sound; tick++) {
      audio.tick();
      heard.push(asked);
    }

    return heard;
  };

  for (const [sound, count] of before) {
    play(sound, count);
  }

  return play(effect, COMPARED_TICKS);
}

/** What a game asks for in each tick of the theme; `act` runs after tick `at`. */
function themeTicks(prepare, { count, at, act }) {
  const ticks = [];
  let asked;
  const output = {
    // Only the tune: a pitched effect plays on voices of its own.
    playTones: (hertz, voicing) => (asked = voicing ? asked : hertz),
    playNoise() {},
    silence: () => (asked = undefined),
  };
  const { audio } = prepare(createGame({ speaker: output }));

  audio.playMusic();

  for (let tick = 1; tick <= count; tick++) {
    audio.tick();
    ticks.push(asked);

    if (tick === at) {
      act(audio);
    }
  }

  return ticks;
}

test('an effect called off before it is heard leaves the theme as it was', () => {
  const callOff = (audio) => {
    audio.play(knockdown, SoundPriority.finish, 'a test');
    audio.stop(knockdown);
  };

  const run = { count: 200, at: 100 };
  const undisturbed = themeTicks(asItIs, { ...run, act() {} });

  assert.deepEqual(themeTicks(asItIs, { ...run, act: callOff }), undisturbed);
  assert.notDeepEqual(
    themeTicks(withRecordedSound, { ...run, act: callOff }),
    undisturbed,
    'in the original the theme fell silent for its pause',
  );
});

for (const [name, cue] of [
  ['held strike', heldStrike],
  ['knockdown', knockdown],
]) {
  test(`the tune plays on under a ${name} and after it is stopped`, () => {
    const run = { count: 160, at: 100 };
    // At the written tempo a tick of the theme and one under an effect carry the tune equally far.
    const written = (game) => {
      game.audio.enqueue(streetTheme);

      return game;
    };

    const continuous = themeTicks(written, { ...run, act() {} });
    const interrupted = themeTicks(written, {
      ...run,
      act(audio) {
        audio.play(cue, priorityOf(cue), name);

        for (let tick = 0; tick < 4; tick++) {
          audio.tick();
          assert.equal(audio.playing, cue);
        }

        audio.stop(cue);
      },
    });

    assert.ok(continuous[run.at]?.some((hz) => hz > 0));
    // The four ticks of the effect are not in the tape, but the tune played on through them.
    const ticksUnder = 4;

    assert.deepEqual(interrupted.slice(0, run.at), continuous.slice(0, run.at));
    assert.deepEqual(interrupted.slice(run.at, -ticksUnder), continuous.slice(run.at + ticksUnder));
  });
}

test('an extra life won when the fanfare has just ended starts it again; while it plays, it goes on', () => {
  const selector = RECORDED_CUES.indexOf('extra-life');
  const score = recorded[selector];
  const length = 36;
  const again = replay(selector, length * 2 + 1, { [length + 1]: ['extraLife'] });

  assert.deepEqual(again.slice(0, length), score.slice(0, length));
  assert.notEqual(again[length + 1], '-', 'the fanfare is heard again');

  const during = replay(selector, length, { 10: ['extraLife'] });

  assert.deepEqual(during, score.slice(0, length));
  assert.equal(priorityOf(extraLife), SoundPriority.award);
});
