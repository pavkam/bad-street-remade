import { basketBaller } from '../game/actors/basket-baller/basket-baller.js';
import { POSTER_WALLS } from './sceneries.js';
import { bulldog } from '../game/actors/bulldog/bulldog.js';
import { fatty } from '../game/actors/fatty/fatty.js';
import { granny } from '../game/actors/granny/granny.js';
import { mafioso } from '../game/actors/mafioso/mafioso.js';
import { motorcyclist } from '../game/actors/motorcyclist/motorcyclist.js';
import { scalper } from '../game/actors/scalper/scalper.js';
import { fightCheckpointGuard } from './checkpoint-fight.js';
import { DEFAULT_STREET_PALETTE } from '../game/streets/appearance.js';
import type { StreetDefinition, StreetLandmark } from '../game/streets/definition.js';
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
  slowMafiosoWave: { at: { percent: 23.61 } },
  mafiosoCheckpointFight: { at: { percent: 40.34 } },
  bulldogAndRepeatedMafiosi: { at: { percent: 64.38 } },
  basketBallerFight: { at: { percent: 73.82 } },
  motorcyclistFinale: { at: { percent: 94.42 } },
} as const satisfies Record<string, StreetLandmark>;

const opening: Stretch = function* (scene) {
  yield scene.spawn(fatty.cast, 'Opening fatty');
  yield scene.spawn(mafioso.cast, 'Opening mafioso', slowFromRight);
  yield scene.waitPast(landmarks.slowMafiosoWave);
  scene.triggerEnemyTimeouts(mafioso.cast, fromRight);
  do {
    yield scene.spawn(mafioso.cast, 'Slow mafioso wave', slowFromRight);
  } while (yield scene.repeatThrough(landmarks.mafiosoCheckpointFight));

  scene.pauseScrolling();
  yield scene.spawn(mafioso.cast, 'First checkpoint mafioso', repeatedFromRight);
  yield scene.spawn(mafioso.cast, 'Second checkpoint mafioso', repeatedFromRight);
  yield scene.waitForEnemies(mafioso.cast, 'Clear the mafiosi', fromRight);
  // The scalper arrives after scrolling resumes, and only then is the checkpoint earned.
  scene.resumeScrolling();
  yield scene.spawn(scalper.cast, 'Checkpoint scalper');
  scene.advanceCheckpoint();
};

const secondEncounter: Stretch = function* (scene) {
  yield scene.spawn(granny.cast, 'Checkpoint granny', fromLeft);
  do {
    yield scene.spawn(mafioso.cast, 'Slow mafioso wave', slowFromRight);
  } while (yield scene.repeatThrough(landmarks.bulldogAndRepeatedMafiosi));

  scene.triggerEnemyTimeouts();
  yield scene.spawn(bulldog.cast, 'Bulldog');
  do {
    yield scene.spawn(mafioso.cast, 'Repeated mafioso wave', repeatedFromRight);
  } while (yield scene.repeatThrough(landmarks.basketBallerFight));

  yield* fightCheckpointGuard(scene, basketBaller.cast, {
    guard: 'Basket baller checkpoint guard',
    cleared: 'Clear the basket baller',
  });
  // Stragglers time out and a scalper follows before the checkpoint is earned.
  scene.resumeScrolling();
  scene.triggerEnemyTimeouts();
  yield scene.spawn(scalper.cast, 'Checkpoint scalper');
  scene.advanceCheckpoint();
};

const finalEncounter: Stretch = function* (scene) {
  yield scene.spawn(granny.cast, 'Final granny', fromLeft);
  do {
    yield scene.spawn(mafioso.cast, 'Slow mafioso wave', slowFromRight);
  } while (yield scene.repeatThrough(landmarks.motorcyclistFinale));

  scene.triggerEnemyTimeouts();
  yield scene.spawn(motorcyclist.cast, 'Final motorcyclist');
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
