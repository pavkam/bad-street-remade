import { biker } from 'badstr/units/enemies/biker.js';
import { blackBelt } from 'badstr/units/enemies/black-belt.js';
import { bruiser } from 'badstr/units/enemies/bruiser.js';
import { bulldog } from 'badstr/units/enemies/bulldog.js';
import { businessman } from 'badstr/units/enemies/businessman.js';
import { cat } from 'badstr/units/enemies/cat.js';
import { catLady } from 'badstr/units/enemies/cat-lady.js';
import { dribbler } from 'badstr/units/enemies/dribbler.js';
import { gorilla } from 'badstr/units/enemies/gorilla.js';
import { granny } from 'badstr/units/enemies/granny.js';
import { invisibleShorty } from 'badstr/units/enemies/invisible-shorty.js';
import { oldMan } from 'badstr/units/enemies/old-man.js';
import { pimp } from 'badstr/units/enemies/pimp.js';
import { shorty } from 'badstr/units/enemies/shorty.js';
import { streetGirl } from 'badstr/units/enemies/street-girl.js';
import { thug } from 'badstr/units/enemies/thug.js';
import {
  dustKick,
  earClap,
  headbutt,
  jumpKick,
  kneeDrive,
  overheadThrow,
  piledriver,
  type PlayerAction,
  punchCombo,
  risingLowBlow,
  slap,
  spinKick,
  swingOpponent,
  turningKnee,
  twoHandedPunch,
  uppercut,
} from 'badstr/units/player.js';
import type { DeclaredUnit } from 'badstr/units/declaration.js';

/** Add a new enemy here. Its own declaration supplies entry sides, companions and poses. */
export const opponents: Record<string, DeclaredUnit> = {
  Thug: thug,
  Granny: granny,
  Bulldog: bulldog,
  Gorilla: gorilla,
  'Black Belt': blackBelt,
  Shorty: shorty,
  Bruiser: bruiser,
  Dribbler: dribbler,
  Biker: biker,
  'Invisible Shorty': invisibleShorty,
  Businessman: businessman,
  Pimp: pimp,
  'Street girl': streetGirl,
  'Old man': oldMan,
  'Cat lady': catLady,
  Cat: cat,
};

/** Add a generator here to make it available on any attack direction in the lab. */
export const moves = {
  'Punch combo': punchCombo,
  Headbutt: headbutt,
  'Spin kick': spinKick,
  'Jump kick': jumpKick,
  Piledriver: piledriver,
  'Knee drive': kneeDrive,
  'Overhead throw': overheadThrow,
  'Rising low blow': risingLowBlow,
  'Swing opponent': swingOpponent,
  'Turning knee': turningKnee,
  'Two-handed punch': twoHandedPunch,
  Slap: slap,
  'Dust kick': dustKick,
  Uppercut: uppercut,
  'Ear clap': earClap,
} satisfies Record<string, PlayerAction>;

/** Whoever is not a volunteer. */
export const BRAWLER = 'Brawler';

/** He has it coming, and he takes every move. */
export const VICTIM = 'Pimp';

/** Down always grabs low, whatever the street. */
export const LOW_GRAB = 'Low grab';

/** A move by the name the lab shows. */
export type MoveName = keyof typeof moves | typeof LOW_GRAB;

/** The initial bindings and street rules for each visit to the lab. */
export const settings = {
  timeLimitSeconds: 999,
  enemyReach: 54,
  fastMomentum: false,
  attacks: {
    up: 'Punch combo',
    forward: 'Headbutt',
    back: 'Spin kick',
  },
} as const;
