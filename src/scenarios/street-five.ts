import { basketBaller } from '../game/actors/basket-baller/spawn.js';
import { POSTER_WALLS } from './sceneries.js';
import { bulldog } from '../game/actors/bulldog/spawn.js';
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
  fromLeft,
  fromRight,
  playFrom,
  repeatedFromRight,
  slowFromRight,
  type Stretch,
} from './street-beats.js';

export const fifthStreet = {
  id: 5,
  nextId: 6,
  timeLimitSeconds: 150,
  // World units (before the margin) within which enemies act on the player.
  // From the fourth street on, enemies engage from 64 units, the longest reach.
  enemyReach: 64,
  fastMomentum: false,
  strikes: { family: 'jumpKick', sweep: true },
  scenery: POSTER_WALLS,
  colors: DEFAULT_STREET_PALETTE,
} as const satisfies StreetDefinition;

export type FifthStreetEntry = 'opening' | 'second-encounter' | 'final-encounter';

const landmarks = {
  slowMafiosoWave: { name: 'Slow mafioso wave', at: percent(23.61) },
  mafiosoCheckpointFight: { name: 'Mafioso checkpoint fight', at: percent(40.34) },
  bulldogAndRepeatedMafiosi: { name: 'Bulldog and repeated mafiosi', at: percent(64.38) },
  basketBallerFight: { name: 'Basket baller fight', at: percent(73.82) },
  motorcyclistFinale: { name: 'Motorcyclist finale', at: percent(94.42) },
} as const satisfies Record<string, StreetLandmark>;

const opening: Stretch = function* (scene) {
  yield scene.spawn(fatty, 'Opening fatty');
  yield scene.spawn(mafioso, 'Opening mafioso', slowFromRight);
  yield scene.waitPast(landmarks.slowMafiosoWave);
  scene.triggerEnemyTimeouts(mafioso, fromRight);
  do {
    yield scene.spawn(mafioso, 'Slow mafioso wave', slowFromRight);
  } while (yield scene.repeatThrough(landmarks.mafiosoCheckpointFight));

  scene.pauseScrolling();
  yield scene.spawn(mafioso, 'First checkpoint mafioso', repeatedFromRight);
  yield scene.spawn(mafioso, 'Second checkpoint mafioso', repeatedFromRight);
  yield scene.waitForEnemies(mafioso, 'Clear the mafiosi', fromRight);
  // The scalper arrives after scrolling resumes, and only then is the checkpoint earned.
  scene.resumeScrolling();
  yield scene.spawn(scalper, 'Checkpoint scalper');
  scene.advanceCheckpoint();
};

const secondEncounter: Stretch = function* (scene) {
  yield scene.spawn(granny, 'Checkpoint granny', fromLeft);
  do {
    yield scene.spawn(mafioso, 'Slow mafioso wave', slowFromRight);
  } while (yield scene.repeatThrough(landmarks.bulldogAndRepeatedMafiosi));

  scene.triggerEnemyTimeouts();
  yield scene.spawn(bulldog, 'Bulldog');
  do {
    yield scene.spawn(mafioso, 'Repeated mafioso wave', repeatedFromRight);
  } while (yield scene.repeatThrough(landmarks.basketBallerFight));

  yield* fightCheckpointGuard(scene, basketBaller, {
    guard: 'Basket baller checkpoint guard',
    cleared: 'Clear the basket baller',
  });
  // Stragglers time out and a scalper follows before the checkpoint is earned.
  scene.resumeScrolling();
  scene.triggerEnemyTimeouts();
  yield scene.spawn(scalper, 'Checkpoint scalper');
  scene.advanceCheckpoint();
};

const finalEncounter: Stretch = function* (scene) {
  yield scene.spawn(granny, 'Final granny', fromLeft);
  do {
    yield scene.spawn(mafioso, 'Slow mafioso wave', slowFromRight);
  } while (yield scene.repeatThrough(landmarks.motorcyclistFinale));

  scene.triggerEnemyTimeouts();
  yield scene.spawn(motorcyclist, 'Final motorcyclist');
};

export function* playFifthStreet(
  scene: EncounterScene,
  entry: FifthStreetEntry,
): ScriptSequence<boolean> {
  yield scene.spawnPlayer('Enter the fifth street');
  yield* playFrom(scene, entry, {
    opening,
    'second-encounter': secondEncounter,
    'final-encounter': finalEncounter,
  });
}
