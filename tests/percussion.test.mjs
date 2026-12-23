import assert from 'node:assert/strict';
import test from 'node:test';
import { patchMs, renderPatch } from '../dist/audio/percussion.js';
import { NO_OUTPUT } from '../dist/audio/index.js';
import { synthesizer } from '../dist/audio/synthesizer.js';
import { AUDIO_INTERVAL_MS } from '../dist/audio/time.js';
import { GameParameters } from '../dist/parameters.js';
import { scores } from '../dist/sounds/effects/scores.js';
import * as sounds from '../dist/sounds/index.js';

const RATE = 48000;
const percussive = Object.entries(scores).filter(([, score]) => score.layers);
/** A fighting sound is over in a moment. These ones are longer, in milliseconds. */
const LONGER_MS = {
  'player-down': 3200,
  'motorcycle-engine': 1500,
  explosion: 1800,
  'overhead-toss': 1000,
  'player-spin': 1000,
  'extra-life': 1700,
};

test('every percussive sound renders the same samples each time, whatever chance does', (t) => {
  assert.ok(percussive.length >= 16);
  const first = percussive.map(([, patch]) => renderPatch(patch, RATE));

  t.mock.method(Math, 'random', () => assert.fail('a sound drew from the game chance'));

  for (const [index, [name, patch]] of percussive.entries()) {
    assert.deepEqual(renderPatch(patch, RATE), first[index], name);
  }
});

test('every percussive sound is short, in range and starts and ends without a click', () => {
  for (const [name, patch] of percussive) {
    const samples = renderPatch(patch, RATE);
    const peak = samples.reduce((most, sample) => Math.max(most, Math.abs(sample)), 0);

    assert.ok(patchMs(patch) <= (LONGER_MS[name] ?? 750), `${name} is short`);
    assert.ok(peak > 0.1 && peak <= 1, `${name} peaks at ${String(peak)}`);
    assert.ok(Math.abs(samples[0]) < 0.02, `${name} starts from silence`);
    assert.ok(Math.abs(samples.at(-1)) < 0.02, `${name} ends in silence`);
  }
});

function listen() {
  const heard = [];
  const audio = synthesizer({
    ...NO_OUTPUT,
    play: (cue) => heard.push(['play', cue]),
    stop: (cue) => heard.push(['stop', cue]),
    stopAll: () => heard.push(['stop all']),
  });

  audio.enqueue(sounds.streetTheme);
  audio.playMusic();

  return { audio, heard };
}

test('a loop rings once while it is asked for and ends when stopped or forgotten', () => {
  const { audio, heard } = listen();
  const { fightCloud } = sounds;

  for (let tick = 0; tick < 24; tick++) {
    if (tick % 4 === 0) {
      audio.play(fightCloud, 'still holding');
    }

    audio.tick();
  }

  assert.deepEqual(heard, [['play', fightCloud]]);
  assert.ok(audio.isHeld(fightCloud));
  audio.stop(fightCloud);
  assert.deepEqual(heard.at(-1), ['stop', fightCloud]);
  assert.ok(!audio.isHeld(fightCloud));

  heard.length = 0;
  audio.play(fightCloud, 'a move that is then cut off');

  for (let tick = 0; tick < 10; tick++) {
    audio.tick();
  }

  assert.deepEqual(heard, [
    ['play', fightCloud],
    ['stop', fightCloud],
  ]);
});

test('the sound switch stops every cue and holds back new ones; the music switch leaves them', () => {
  const { audio, heard } = listen();

  audio.play(sounds.jump, 'a jump');
  audio.toggleMusic();
  audio.play(sounds.punch, 'a punch without music');
  audio.toggleMusic();
  assert.deepEqual(heard, [
    ['play', sounds.jump],
    ['play', sounds.punch],
  ]);

  audio.toggleSound();
  audio.play(sounds.kick, 'muted');
  assert.deepEqual(heard.slice(2), [['stop all']]);
});

test('the tune keeps its time whatever sounds over it', () => {
  /** When each tick of the tune falls in six seconds, with cues asked for along the way. */
  function ticks(cues) {
    const times = [];
    let now = 0;
    const note = () => times.push(now);
    const audio = synthesizer({ ...NO_OUTPUT, playTones: note, silence: note });
    const tick = audio.timer(0);

    audio.enqueue(sounds.streetTheme, GameParameters.clock.musicRate);
    audio.playMusic();

    for (now = 1; now <= 6000; now++) {
      if (now % 500 === 0) {
        cues.forEach((cue) => audio.play(cue, 'mid phrase'));
      }

      tick(now);
    }

    return times;
  }

  const alone = ticks([]);
  const { extraLife, purseThrow, fightCloud, punch } = sounds;

  assert.ok(alone.length > 80);
  assert.deepEqual(ticks([extraLife, purseThrow, fightCloud, punch]), alone);
});

test('the tune keeps its written time for ten minutes, however unevenly the page wakes', () => {
  const due = [];
  const note = (...asked) => due.push(asked.at(-1).due);
  const audio = synthesizer({
    ...NO_OUTPUT,
    playTones: (tones, attacks, beat) => note(beat),
    silence: note,
  });
  const tick = audio.timer(0);

  audio.enqueue(sounds.streetTheme, GameParameters.clock.musicRate);
  audio.playMusic();

  for (let now = 0, wake = 0; now < 600_000; wake++) {
    // Mostly every 8 ms, sometimes held up for as long as a slow street takes to load.
    now += wake % 97 === 0 ? 310.7 : 8 + ((wake * 37) % 23);
    tick(now);
  }

  const written = due.slice(1).map((time, index) => time - due[index]);
  // The opening rest runs on the clock of the score, the tune at the speed of the game.
  const played = written.slice(20);
  const interval = AUDIO_INTERVAL_MS / GameParameters.clock.musicRate;

  assert.ok(played.length > 8900);
  assert.ok(played.every((gap) => Math.abs(gap - interval) < 1e-6));
});

test('bad patch data fails before a fight', () => {
  const layer = { wave: 'sine', hz: 100, level: 1, decayMs: 100 };

  renderPatch({ layers: [layer] }, RATE);

  for (const invalid of [
    { wave: 'brass' },
    { hz: 0 },
    { hz: undefined },
    { level: -1 },
    { decayMs: 0 },
    { decayMs: 9000 },
    { drive: 0 },
    { pan: 1 },
    { filter: { type: 'notch', hz: 100 } },
    { filter: { type: 'lowpass', hz: -1 } },
  ]) {
    assert.throws(() => renderPatch({ layers: [{ ...layer, ...invalid }] }, RATE), /./);
  }

  assert.throws(() => renderPatch({ layers: [] }, RATE), /layer/);
  assert.throws(() => renderPatch({ layers: [layer], gainDb: 30 }, RATE), /decibels/);
});
