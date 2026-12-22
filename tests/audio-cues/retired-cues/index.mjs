// The pitched scores the attack sounds had until 2026-12-21, when synthesized percussion replaced
// them in the game (docs/evidence/compatibility.md, "Music and effects"). They still play through the
// sequencer, so the recordings of the original keep checking its notes, instruments and priorities.
import { readFileSync } from 'node:fs';
import { effect } from '../../../dist/sounds/effects/index.js';
import { jump as shippedJump } from '../../adapters/pitched-scores.mjs';
import { nameSounds } from '../../adapters/recorded/cue-numbers.mjs';

const NAMES = [
  'punch',
  'low-hit',
  'knockback',
  'headbutt',
  'knee-drive',
  'landing',
  'spinning-hit',
  'knockdown',
  'held-strike',
  'held-strike-finale',
  'thug-middle-strike',
  'thug-outer-strike',
  'bulldog-attack',
  'fuse-impact',
  'recovery',
];

// The jump went back to its pitched score, so the recordings check the shipped one.
export const retired = {
  ...Object.fromEntries(
    NAMES.map((name) => [
      name.replace(/-(\w)/g, (_, letter) => letter.toUpperCase()),
      effect(JSON.parse(readFileSync(new URL(`./${name}.json`, import.meta.url), 'utf8'))),
    ]),
  ),
  jump: shippedJump,
};

// Known by the names the recordings give them, so tests can ask for their priorities.
nameSounds(retired);

export const {
  punch,
  lowHit,
  knockback,
  headbutt,
  kneeDrive,
  jump,
  landing,
  spinningHit,
  knockdown,
  heldStrike,
  heldStrikeFinale,
  thugMiddleStrike,
  thugOuterStrike,
  bulldogAttack,
  fuseImpact,
  recovery,
} = retired;
