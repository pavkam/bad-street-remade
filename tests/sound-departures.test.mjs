import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { Game } from '../dist/game.js';
import { extraLife } from '../dist/sounds/extra-life.js';
import { Strength } from '../dist/sounds/game-sound.js';
import { knockdown } from '../dist/sounds/knockdown.js';
import { streetTheme } from '../dist/sounds/street-theme.js';
import { soundsOf, startedCue } from './adapters/audio-cue.mjs';
import { RECORDED_CUES } from './adapters/recorded/cue-numbers.mjs';
import { withRecordedSound } from './adapters/recorded/recorded-sound.mjs';
import { cueRecorder } from './audio-cues/capture.mjs';
import { firstEffects } from './pins/sound-departures/sound-departures.mjs';

// Where the game's sound departs from the original on purpose (docs/evidence/compatibility.md). Everywhere
// else it is compared with the recordings, with these departures taken back (recorded/recorded-sound.mjs).

const THEME = 1;
const BLOWS = ['punch', 'forward-strike', 'knockback'];
const COMPARED_TICKS = 80;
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
const replay = await cueRecorder('.', {}, asItIs);
const soundFor = await soundsOf('.');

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

    // The two voices take turns from whichever was heard last, so each is compared by itself.
    for (const voice of ['0/', '2/']) {
      const heard = (asked) => asked.filter((call) => call.startsWith(voice));

      assert.deepEqual(
        heard(ticks.slice(askedAt, askedAt + length)),
        heard(score.slice(0, length)),
      );
    }

    const original = withRecordedSound(new Game());

    original.audio.playTrack();
    original.audio.playEffect(soundFor(selector));
    assert.equal(original.audio.playing, streetTheme, 'in the original the theme goes on');
  });
}

test('the blows are the weakest effects, and only the theme is weaker', () => {
  const strengths = RECORDED_CUES.map((_, selector) => soundFor(selector)).filter(
    (sound) => sound !== undefined && !sound.name.startsWith('unused-'),
  );

  for (const { name, strength } of strengths) {
    if (name === 'street-theme') {
      assert.ok(strength < Strength.Blow);
    } else if (BLOWS.includes(name)) {
      assert.equal(strength, Strength.Blow);
    } else {
      assert.ok(strength > Strength.Blow, `${name} still cuts across every blow`);
    }
  }
});

test('a game begins with the voices of the effects at rest, and after a knockdown they are as in the original', () => {
  for (const [name, { selector, dos, now }] of Object.entries(firstEffects)) {
    assert.equal(RECORDED_CUES[selector], name);
    assert.equal(recorded[selector].slice(0, 8).join(' '), dos, `${name}: the original`);
    assert.equal(replay(selector, 8).join(' '), now, `${name}: the game`);
  }

  for (const [selector, name] of RECORDED_CUES.entries()) {
    if (selector > 0 && !name.startsWith('unused-') && !(name in firstEffects)) {
      const ticks = replay(selector, COMPARED_TICKS);

      assert.deepEqual(ticks, recorded[selector].slice(0, COMPARED_TICKS), `${name} is as it was`);
    }
  }

  // A hit after a knockdown: both games have the voices where that knockdown left them.
  const hit = RECORDED_CUES.indexOf('low-hit');
  const afterKnockdown = (prepare) => {
    const heard = [];
    const output = {
      playTone: (hertz) => heard.push(hertz),
      playNoise() {},
      silence: () => heard.push(undefined),
    };
    const { audio } = prepare(new Game({}, { speaker: output }));

    for (const sound of [knockdown, soundFor(hit)]) {
      audio.playEffect(sound);

      for (let tick = 0; tick < COMPARED_TICKS; tick++) {
        audio.tick();
      }
    }

    return heard.slice(COMPARED_TICKS);
  };

  assert.deepEqual(afterKnockdown(asItIs), afterKnockdown(withRecordedSound));
});

/** What a game asks for in each tick of the theme; `act` runs after tick `at`. */
function themeTicks(prepare, { count, at, act }) {
  const ticks = [];
  let asked;
  const output = {
    playTone: (hertz) => (asked = hertz),
    playNoise() {},
    silence: () => (asked = undefined),
  };
  const { audio } = prepare(new Game({}, { speaker: output }));

  audio.playTrack();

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
    audio.playEffect(knockdown);
    audio.stopEffect(knockdown);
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

test('after an effect that was heard the theme is silent for its whole pause', () => {
  const at = 100;
  const played = 4;
  const { audio } = new Game();

  audio.playTrack();

  for (let tick = 0; tick < at; tick++) {
    audio.tick();
  }

  audio.playEffect(knockdown);

  for (let tick = 0; tick < played; tick++) {
    audio.tick();
  }

  audio.stopEffect(knockdown);

  for (let step = 0; step < streetTheme.pauseSteps; step++) {
    audio.step();
    assert.equal(startedCue(audio), knockdown, 'the theme waits');
  }

  audio.step();
  assert.equal(startedCue(audio), streetTheme);
});

test('an extra life won when the fanfare has just ended starts it again; while it plays, it goes on', () => {
  const selector = RECORDED_CUES.indexOf('extra-life');
  const score = recorded[selector];
  const length = 36;
  const again = replay(selector, length * 2 + 1, { [length + 1]: ['extraLife'] });

  assert.deepEqual(again.slice(0, length), score.slice(0, length));
  assert.notEqual(again[length + 1], '-', 'the fanfare is heard again');

  const during = replay(selector, length, { 10: ['extraLife'] });

  assert.deepEqual(during, score.slice(0, length));
  assert.equal(extraLife.strength, Strength.Fanfare);
});
