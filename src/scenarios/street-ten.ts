import { basketBaller } from '../game/actors/basket-baller/spawn.js';
import { POSTER_WALLS } from './sceneries.js';
import { fatty } from '../game/actors/fatty/spawn.js';
import { granny } from '../game/actors/granny/spawn.js';
import { mafioso } from '../game/actors/mafioso/spawn.js';
import { motorcyclist } from '../game/actors/motorcyclist/spawn.js';
import { scalper } from '../game/actors/scalper/spawn.js';
import { fightCheckpointGuard } from './checkpoint-fight.js';
import { DEFAULT_STREET_PALETTE } from '../game/streets/appearance.js';
import type { StreetDefinition, StreetLandmark } from '../game/streets/definition.js';
import { percent } from '../game/streets/progress.js';
import type { EncounterScene } from '../game/streets/encounter.js';
import type { ScriptSequence } from '../game/scripting.js';
import {
  arriveAt,
  fromRight,
  marginFromRight,
  playFrom,
  repeatedFromRight,
  type Stretch,
} from './street-beats.js';

/**
 * Variant 10 ends the original progression by looping back to variant 6. The stage number shown
 * to the player keeps counting while the content variant repeats.
 */
export const tenthStreet = {
  id: 10,
  nextId: 6,
  timeLimitSeconds: 150,
  // World units (before the margin) within which enemies act on the player.
  // From the fourth street on, enemies engage from 64 units, the longest reach.
  enemyReach: 64,
  fastMomentum: true,
  strikes: { family: 'jumpKick', sweep: false },
  scenery: POSTER_WALLS,
  colors: DEFAULT_STREET_PALETTE,
} as const satisfies StreetDefinition;

export type TenthStreetEntry = 'opening' | 'second-encounter' | 'final-encounter';

const landmarks = {
  basketBaller: { name: 'Basket baller', at: percent(21.46) },
  motorcyclistFight: { name: 'Motorcyclist fight', at: percent(40.34) },
  motorcyclistWave: { name: 'Motorcyclist wave', at: percent(42.49) },
  basketBallerFight: { name: 'Basket baller fight', at: percent(73.82) },
  motorcyclistFinale: { name: 'Motorcyclist finale', at: percent(93.56) },
} as const satisfies Record<string, StreetLandmark>;

const opening: Stretch = function* (scene) {
  yield scene.spawn(mafioso, 'Opening mafioso', repeatedFromRight);
  yield scene.spawn(granny, 'Opening granny', fromRight);
  yield* arriveAt(scene, landmarks.basketBaller);
  yield scene.spawn(basketBaller, 'Basket baller');
  do {
    yield scene.spawn(mafioso, 'Margin mafioso wave', marginFromRight);
  } while (yield scene.repeatThrough(landmarks.motorcyclistFight));

  yield* fightCheckpointGuard(scene, motorcyclist, {
    guard: 'Checkpoint motorcyclist',
    cleared: 'Clear the motorcyclist',
  });
  // The scalper arrives after scrolling resumes, and only then is the checkpoint earned.
  scene.resumeScrolling();
  yield scene.spawn(scalper, 'Checkpoint scalper');
  scene.advanceCheckpoint();
};

const secondEncounter: Stretch = function* (scene) {
  yield* arriveAt(scene, landmarks.motorcyclistWave);
  do {
    yield scene.spawn(motorcyclist, 'Motorcyclist wave');
  } while (yield scene.repeatThrough(landmarks.basketBallerFight));

  scene.pauseScrolling();
  yield scene.spawn(mafioso, 'Margin mafioso', marginFromRight);
  yield scene.spawn(mafioso, 'Repeated mafioso', repeatedFromRight);
  yield scene.spawn(basketBaller, 'Basket baller checkpoint guard');
  yield scene.waitForEnemies(basketBaller, 'Clear the basket baller');
  // Stragglers time out after scrolling resumes, and the checkpoint is earned last.
  scene.resumeScrolling();
  scene.triggerEnemyTimeouts();
  scene.advanceCheckpoint();
};

const finalEncounter: Stretch = function* (scene) {
  yield scene.spawn(mafioso, 'Final mafioso', repeatedFromRight);
  yield scene.spawn(granny, 'Final granny', fromRight);
  do {
    yield scene.spawn(motorcyclist, 'Motorcyclist wave');
  } while (yield scene.repeatThrough(landmarks.motorcyclistFinale));

  yield scene.spawn(basketBaller, 'Final basket baller');
  yield scene.spawn(fatty, 'Final fatty');
  yield scene.spawn(mafioso, 'Final repeated mafioso', repeatedFromRight);
  yield scene.spawn(mafioso, 'Final margin mafioso', marginFromRight);
  yield scene.spawn(motorcyclist, 'First closing motorcyclist');
  yield scene.spawn(motorcyclist, 'Second closing motorcyclist');
};

export function* playTenthStreet(
  scene: EncounterScene,
  entry: TenthStreetEntry,
): ScriptSequence<boolean> {
  yield scene.spawnPlayer('Enter the tenth street');
  yield* playFrom(scene, entry, {
    opening,
    'second-encounter': secondEncounter,
    'final-encounter': finalEncounter,
  });
}
