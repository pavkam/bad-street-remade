import assert from 'node:assert/strict';
import test from 'node:test';
import { soundsOf } from './adapters/audio-cue.mjs';
import { priorityRanks } from './adapters/priority-ranks.mjs';
import { readdirSync, readFileSync } from 'node:fs';
import { SoundPriority } from '../dist/actors/sound-priority.js';
import * as shippedSounds from '../dist/sounds/index.js';
import {
  nameOfSound,
  priorityOf,
  RECORDED_CUES,
  recordedPriorities,
} from './adapters/recorded/cue-numbers.mjs';

// The cue catalog as it was before ids, names and priorities came from one table.
const CATALOG = {
  ids: {
    Silence: 0,
    StreetTheme: 1,
    HeldStrikeFinale: 2,
    BulldogAttack: 3,
    ExtraLife: 4,
    UnusedRisingSlide: 5,
    GrannyTurn: 6,
    ForwardStrike: 7,
    LowHit: 8,
    SpinningHit: 9,
    MafiosoMiddleStrike: 10,
    Jump: 11,
    Landing: 12,
    UnusedOctaveSweep: 13,
    LiftStrike: 14,
    Punch: 15,
    MafiosoOuterStrike: 16,
    Knockback: 17,
    GrannyProjectile: 18,
    UnusedSustainedFifth: 19,
    HeldStrike: 20,
    FuseImpact: 21,
    Recovery: 22,
    Knockdown: 23,
  },
  names: {
    1: 'street-theme',
    2: 'held-strike-finale',
    3: 'bulldog-attack',
    4: 'extra-life',
    5: 'unused-rising-slide',
    6: 'granny-turn',
    7: 'forward-strike',
    8: 'low-hit',
    9: 'spinning-hit',
    10: 'mafioso-middle-strike',
    11: 'jump',
    12: 'landing',
    13: 'unused-octave-sweep',
    14: 'lift-strike',
    15: 'punch',
    16: 'mafioso-outer-strike',
    17: 'knockback',
    18: 'granny-projectile',
    19: 'unused-sustained-fifth',
    20: 'held-strike',
    21: 'fuse-impact',
    22: 'recovery',
    23: 'knockdown',
  },
  selectors: {
    'street-theme': 1,
    'held-strike-finale': 2,
    'bulldog-attack': 3,
    'extra-life': 4,
    'unused-rising-slide': 5,
    'granny-turn': 6,
    'forward-strike': 7,
    'low-hit': 8,
    'spinning-hit': 9,
    'mafioso-middle-strike': 10,
    jump: 11,
    landing: 12,
    'unused-octave-sweep': 13,
    'lift-strike': 14,
    punch: 15,
    'mafioso-outer-strike': 16,
    knockback: 17,
    'granny-projectile': 18,
    'unused-sustained-fifth': 19,
    'held-strike': 20,
    'fuse-impact': 21,
    recovery: 22,
    knockdown: 23,
  },
  // The original's numbers; only their order is pinned (tests/adapters/priority-ranks.mjs).
  priorities: priorityRanks([
    0, 0, 255, 127, 126, 100, 1, 0, 129, 129, 4, 90, 1, 120, 3, 0, 4, 0, 126, 0, 130, 160, 160, 255,
  ]),
};

const sounds = await soundsOf('.');

test('the sounds keep every selector, name and place in the order of priority', () => {
  // Silence has no sound.
  const named = RECORDED_CUES.map((_, selector) => [nameOfSound(sounds(selector)), selector]).slice(
    1,
  );

  assert.deepEqual(
    {
      ids: Object.fromEntries(RECORDED_CUES.map((name, selector) => [pascalCase(name), selector])),
      names: Object.fromEntries(named.map(([name, selector]) => [selector, name])),
      selectors: Object.fromEntries(named),
      priorities: priorityRanks(recordedPriorities()),
    },
    CATALOG,
  );
});

test('every sound stands in the file of its name, and the index gives them all', async () => {
  const index = await import('../dist/sounds/index.js');
  const files = readdirSync('dist/sounds').filter((path) => path.endsWith('.js'));

  for (const file of files.filter((path) => path !== 'index.js')) {
    const [[name, sound], ...others] = Object.entries(await import(`../dist/sounds/${file}`));

    assert.deepEqual(others, [], `${file} is one sound`);
    assert.equal(index[name], sound, `${file} is in the index`);
    assert.equal(`${name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}.js`, file);
  }

  assert.equal(Object.keys(index).length, files.length - 1);
});

test('a sound is asked for with the same priority everywhere', () => {
  const asked = new Map();

  for (const path of readdirSync('src', { recursive: true }).filter((name) =>
    name.endsWith('.ts'),
  )) {
    const source = readFileSync(`src/${path}`, 'utf8');

    for (const [, sound, priority] of source.matchAll(
      /\.(?:sound|play)\(\s*(\w+),\s*SoundPriority\.(\w+)/g,
    )) {
      const name = new RegExp(`(\\w+) as ${sound}\\b`).exec(source)?.[1] ?? sound;

      asked.set(name, (asked.get(name) ?? new Set()).add(SoundPriority[priority]));
    }
  }

  // These are the priorities the recordings are played with.
  assert.deepEqual(
    Object.fromEntries([...asked].map(([name, priorities]) => [name, [...priorities]]).sort()),
    Object.fromEntries(
      Object.entries(shippedSounds)
        .filter(([, sound]) => Number.isFinite(priorityOf(sound)))
        .map(([name, sound]) => [name, [priorityOf(sound)]])
        .sort(),
    ),
  );
});

const pascalCase = (name) => name.replace(/(^|-)([a-z])/g, (_, __, letter) => letter.toUpperCase());
