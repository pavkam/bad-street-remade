import bulldogAttack from './bulldog-attack.json' with { type: 'json' };
import extraLife from './extra-life.json' with { type: 'json' };
import fuseImpact from './fuse-impact.json' with { type: 'json' };
import grab from './grab.json' with { type: 'json' };
import grannyProjectile from './granny-projectile.json' with { type: 'json' };
import grannyTurn from './granny-turn.json' with { type: 'json' };
import headbutt from './headbutt.json' with { type: 'json' };
import heldStrikeFinale from './held-strike-finale.json' with { type: 'json' };
import heldStrike from './held-strike.json' with { type: 'json' };
import impact from './impact.json' with { type: 'json' };
import jump from './jump.json' with { type: 'json' };
import kick from './kick.json' with { type: 'json' };
import kneeDrive from './knee-drive.json' with { type: 'json' };
import knockback from './knockback.json' with { type: 'json' };
import knockdown from './knockdown.json' with { type: 'json' };
import landing from './landing.json' with { type: 'json' };
import leap from './leap.json' with { type: 'json' };
import lowHit from './low-hit.json' with { type: 'json' };
import punch from './punch.json' with { type: 'json' };
import recovery from './recovery.json' with { type: 'json' };
import slam from './slam.json' with { type: 'json' };
import spinningHit from './spinning-hit.json' with { type: 'json' };
import swing from './swing.json' with { type: 'json' };
import thugMiddleStrike from './thug-middle-strike.json' with { type: 'json' };
import thugOuterStrike from './thug-outer-strike.json' with { type: 'json' };
import catScreech from './cat-screech.json' with { type: 'json' };
import catYowl from './cat-yowl.json' with { type: 'json' };
import cane from './cane.json' with { type: 'json' };
import briefcase from './briefcase.json' with { type: 'json' };
import phoneRing from './phone-ring.json' with { type: 'json' };
import gumPop from './gum-pop.json' with { type: 'json' };
import pimpWhistle from './pimp-whistle.json' with { type: 'json' };
import handbag from './handbag.json' with { type: 'json' };
import shoeWhistle from './shoe-whistle.json' with { type: 'json' };
import slapHit from './slap-hit.json' with { type: 'json' };
import earClapHit from './ear-clap-hit.json' with { type: 'json' };
import uppercutHit from './uppercut-hit.json' with { type: 'json' };
import dustScuff from './dust-scuff.json' with { type: 'json' };
import type { Patch } from '../../audio/percussion.js';
import type { Score } from './index.js';

/**
 * The score of every cue, by its name. The recordings in assets/sounds are made from these (`npm run
 * sounds:bake`): the game plays the recordings, and only tools, tests and the Punch Lab read the scores.
 */
export const scores: Readonly<Record<string, Score | Patch>> = {
  'bulldog-attack': bulldogAttack as Score | Patch,
  'extra-life': extraLife,
  'fuse-impact': fuseImpact as Score | Patch,
  grab: grab as Score | Patch,
  'granny-projectile': grannyProjectile,
  'granny-turn': grannyTurn,
  headbutt: headbutt as Score | Patch,
  'held-strike-finale': heldStrikeFinale as Score | Patch,
  'held-strike': heldStrike as Score | Patch,
  impact: impact as Score | Patch,
  jump,
  kick: kick as Score | Patch,
  'knee-drive': kneeDrive as Score | Patch,
  knockback: knockback as Score | Patch,
  knockdown: knockdown as Score | Patch,
  landing: landing as Score | Patch,
  leap: leap as Score | Patch,
  'low-hit': lowHit as Score | Patch,
  punch: punch as Score | Patch,
  recovery: recovery as Score | Patch,
  slam: slam as Score | Patch,
  'spinning-hit': spinningHit as Score | Patch,
  swing: swing as Score | Patch,
  'thug-middle-strike': thugMiddleStrike as Score | Patch,
  'thug-outer-strike': thugOuterStrike as Score | Patch,
  'cat-screech': catScreech as Score | Patch,
  'cat-yowl': catYowl as Score | Patch,
  cane: cane as Score | Patch,
  briefcase: briefcase as Score | Patch,
  'phone-ring': phoneRing as Score | Patch,
  'gum-pop': gumPop as Score | Patch,
  'pimp-whistle': pimpWhistle as Score | Patch,
  handbag: handbag as Score | Patch,
  'shoe-whistle': shoeWhistle as Score | Patch,
  'slap-hit': slapHit as Score | Patch,
  'ear-clap-hit': earClapHit as Score | Patch,
  'uppercut-hit': uppercutHit as Score | Patch,
  'dust-scuff': dustScuff as Score | Patch,
};
