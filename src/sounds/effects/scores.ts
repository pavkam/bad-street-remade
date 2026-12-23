import bulldogBark from './bulldog-bark.json' with { type: 'json' };
import extraLife from './extra-life.json' with { type: 'json' };
import explosion from './explosion.json' with { type: 'json' };
import grab from './grab.json' with { type: 'json' };
import purseThrow from './purse-throw.json' with { type: 'json' };
import purseSpin from './purse-spin.json' with { type: 'json' };
import headbutt from './headbutt.json' with { type: 'json' };
import overheadToss from './overhead-toss.json' with { type: 'json' };
import fightCloud from './fight-cloud.json' with { type: 'json' };
import streetShake from './street-shake.json' with { type: 'json' };
import jump from './jump.json' with { type: 'json' };
import kick from './kick.json' with { type: 'json' };
import kneeDrive from './knee-drive.json' with { type: 'json' };
import shove from './shove.json' with { type: 'json' };
import playerDown from './player-down.json' with { type: 'json' };
import landing from './landing.json' with { type: 'json' };
import leap from './leap.json' with { type: 'json' };
import heavyPunch from './heavy-punch.json' with { type: 'json' };
import punch from './punch.json' with { type: 'json' };
import motorcycleEngine from './motorcycle-engine.json' with { type: 'json' };
import slam from './slam.json' with { type: 'json' };
import playerHurt from './player-hurt.json' with { type: 'json' };
import swing from './swing.json' with { type: 'json' };
import knifeThrust from './knife-thrust.json' with { type: 'json' };
import slash from './slash.json' with { type: 'json' };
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
import gorillaSwing from './gorilla-swing.json' with { type: 'json' };
import kittyCall from './kitty-call.json' with { type: 'json' };
import playerSpin from './player-spin.json' with { type: 'json' };
import dogPaws from './dog-paws.json' with { type: 'json' };
import dogClaws from './dog-claws.json' with { type: 'json' };
import dogLeap from './dog-leap.json' with { type: 'json' };
import karatePunch from './karate-punch.json' with { type: 'json' };
import ballThrow from './ball-throw.json' with { type: 'json' };
import ballBounce from './ball-bounce.json' with { type: 'json' };
import bellyBump from './belly-bump.json' with { type: 'json' };
import coatFlap from './coat-flap.json' with { type: 'json' };
import bananaThrow from './banana-throw.json' with { type: 'json' };
import type { Patch } from '../../audio/percussion.js';
import type { Score } from './index.js';

/**
 * The score of every cue, by its name. The recordings in assets/sounds are made from these (`npm run
 * sounds:bake`): the game plays the recordings, and only tools, tests and the Punch Lab read the scores.
 */
export const scores: Readonly<Record<string, Score | Patch>> = {
  'bulldog-bark': bulldogBark as Score | Patch,
  'extra-life': extraLife as Score | Patch,
  explosion: explosion as Score | Patch,
  grab: grab as Score | Patch,
  'purse-throw': purseThrow,
  'purse-spin': purseSpin,
  headbutt: headbutt as Score | Patch,
  'overhead-toss': overheadToss as Score | Patch,
  'fight-cloud': fightCloud as Score | Patch,
  'street-shake': streetShake as Score | Patch,
  jump,
  kick: kick as Score | Patch,
  'knee-drive': kneeDrive as Score | Patch,
  shove: shove as Score | Patch,
  'player-down': playerDown as Score | Patch,
  landing: landing as Score | Patch,
  leap: leap as Score | Patch,
  'heavy-punch': heavyPunch as Score | Patch,
  punch: punch as Score | Patch,
  'motorcycle-engine': motorcycleEngine as Score | Patch,
  slam: slam as Score | Patch,
  'player-hurt': playerHurt as Score | Patch,
  swing: swing as Score | Patch,
  'knife-thrust': knifeThrust as Score | Patch,
  slash: slash as Score | Patch,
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
  'gorilla-swing': gorillaSwing as Score | Patch,
  'player-spin': playerSpin as Score | Patch,
  'kitty-call': kittyCall as Score | Patch,
  'dog-paws': dogPaws as Score | Patch,
  'dog-claws': dogClaws as Score | Patch,
  'dog-leap': dogLeap as Score | Patch,
  'karate-punch': karatePunch as Score | Patch,
  'ball-throw': ballThrow as Score | Patch,
  'ball-bounce': ballBounce as Score | Patch,
  'belly-bump': bellyBump as Score | Patch,
  'coat-flap': coatFlap as Score | Patch,
  'banana-throw': bananaThrow as Score | Patch,
};
