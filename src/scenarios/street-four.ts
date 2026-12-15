import { cast } from './cast.js';
import { fightCheckpointGuard } from './checkpoint-fight.js';
import { SpawnBehavior } from '../game/actors/action.js';
import { DEFAULT_STREET_PALETTE } from '../game/streets/appearance.js';
import type { StreetDefinition, StreetLandmark } from '../game/streets/definition.js';
import type { EncounterScene } from '../game/streets/encounter.js';
import type { ScriptSequence } from '../game/scripting.js';

export const fourthStreet = {
  id: 4,
  nextId: 5,
  timeLimitSeconds: 150,
  // Pixels (before the margin) within which enemies act on the player.
  // From the fourth street on, enemies engage from 32 pixels, the longest reach.
  enemyReach: 32,
  fastMomentum: false,
  backgroundLayout: 3,
  colors: DEFAULT_STREET_PALETTE,
} as const satisfies StreetDefinition;

export type FourthStreetEntry = 'opening' | 'second-encounter' | 'final-encounter';

// Each landmark is named for the encounter it releases. The opening, the second encounter
// and the final stretch each have their own run of landmarks.
const landmarks = {
  grannyAndGorilla: { name: 'Granny and gorilla', afterWorldColumn: 50 },
  gorillaAmbush: { name: 'Gorilla ambush', afterWorldColumn: 60 },
  bulldogAmbush: { name: 'Bulldog ambush', afterWorldColumn: 70 },
  secondGrannyAndGorilla: { name: 'Second granny and gorilla', afterWorldColumn: 80 },
  lastGorillaBeforeKarate: { name: 'Last gorilla before the karate guy', afterWorldColumn: 90 },
  karateFight: { name: 'Karate fight', afterWorldColumn: 101 },
  bulldogAndGranny: { name: 'Bulldog and granny', afterWorldColumn: 150 },
  marginMafioso: { name: 'Margin mafioso', afterWorldColumn: 160 },
  bulldogAndSlowMafioso: { name: 'Bulldog and slow mafioso', afterWorldColumn: 185 },
  fattyFight: { name: 'Fatty fight', afterWorldColumn: 194 },
  finalGranny: { name: 'Final granny', afterWorldColumn: 210 },
  slowMafiosoWave: { name: 'Slow mafioso wave', afterWorldColumn: 220 },
  finalMarginMafioso: { name: 'Final margin mafioso', afterWorldColumn: 225 },
  finalFatty: { name: 'Final fatty', afterWorldColumn: 230 },
} as const satisfies Record<string, StreetLandmark>;

export function* playFourthStreet(
  scene: EncounterScene,
  entry: FourthStreetEntry,
): ScriptSequence<boolean> {
  yield scene.spawnPlayer('Enter the fourth street');

  if (entry === 'opening') {
    yield scene.spawn(cast.rightFacingMafioso, 'Opening rush', SpawnBehavior.FastApproach);
    yield scene.spawn(cast.gorilla, 'Opening gorilla');
    yield scene.waitPast(landmarks.grannyAndGorilla);
    scene.triggerEnemyTimeouts();
    yield scene.spawn(cast.leftFacingGranny, 'Granny');
    yield scene.spawn(cast.gorilla, 'Gorilla with granny');
    yield scene.waitPast(landmarks.gorillaAmbush);
    scene.triggerEnemyTimeouts();
    yield scene.spawn(cast.gorilla, 'Gorilla ambush');
    yield scene.waitPast(landmarks.bulldogAmbush);
    yield scene.spawn(cast.bulldog, 'Bulldog ambush');
    yield scene.waitPast(landmarks.secondGrannyAndGorilla);
    scene.triggerEnemyTimeouts();
    yield scene.spawn(cast.leftFacingGranny, 'Second granny');
    yield scene.spawn(cast.gorilla, 'Gorilla with second granny');
    yield scene.waitPast(landmarks.lastGorillaBeforeKarate);
    scene.triggerEnemyTimeouts();
    yield scene.spawn(cast.gorilla, 'Last gorilla before the karate guy');
    yield scene.waitPast(landmarks.karateFight);
    scene.triggerEnemyTimeouts();
    yield* fightCheckpointGuard(scene, cast.karateGuy, {
      guard: 'Karate checkpoint guard',
      cleared: 'Clear the karate guy',
    });
    // The scalper arrives after scrolling resumes, and only then is the checkpoint earned.
    scene.resumeScrolling();
    yield scene.spawn(cast.scalper, 'Checkpoint scalper', SpawnBehavior.Patrol);
    scene.advanceCheckpoint();
  }

  if (entry !== 'final-encounter') {
    yield scene.spawn(cast.rightFacingGranny, 'Checkpoint granny');
    do {
      yield scene.spawn(cast.gorilla, 'Gorilla wave');
    } while (yield scene.repeatThrough(landmarks.bulldogAndGranny));

    scene.triggerEnemyTimeouts();
    yield scene.spawn(cast.bulldog, 'Bulldog');
    yield scene.spawn(cast.rightFacingGranny, 'Granny with bulldog');
    yield scene.waitPast(landmarks.marginMafioso);
    scene.triggerEnemyTimeouts();
    yield scene.spawn(cast.leftFacingMafioso, 'Margin mafioso', SpawnBehavior.MarginApproach);
    do {
      yield scene.spawn(cast.leftFacingMafioso, 'Mafioso wave', SpawnBehavior.FastApproach);
    } while (yield scene.repeatThrough(landmarks.bulldogAndSlowMafioso));

    scene.triggerEnemyTimeouts();
    yield scene.spawn(cast.bulldog, 'Bulldog with slow mafioso');
    yield scene.spawn(cast.leftFacingMafioso, 'Slow mafioso', SpawnBehavior.SlowApproach);
    yield scene.waitPast(landmarks.fattyFight);
    scene.triggerEnemyTimeouts();
    scene.pauseScrolling();
    yield scene.spawn(cast.gorilla, 'Gorilla beside the fatty');
    yield scene.spawn(cast.fatty, 'Fatty checkpoint guard');
    yield scene.waitForEnemies(cast.fatty, 'Clear the fatty');
    scene.resumeAtNextCheckpoint();
  }

  yield scene.spawn(cast.scalper, 'Final scalper');
  yield scene.spawn(cast.leftFacingMafioso, 'Final rush', SpawnBehavior.FastApproach);
  yield scene.waitPast(landmarks.finalGranny);
  yield scene.spawn(cast.leftFacingGranny, 'Final granny');
  yield scene.waitPast(landmarks.slowMafiosoWave);
  do {
    yield scene.spawn(cast.leftFacingMafioso, 'Slow mafioso wave', SpawnBehavior.SlowApproach);
  } while (yield scene.repeatThrough(landmarks.finalMarginMafioso));

  yield scene.spawn(cast.leftFacingMafioso, 'Final margin mafioso', SpawnBehavior.MarginApproach);
  yield scene.waitPast(landmarks.finalFatty);
  yield scene.spawn(cast.fatty, 'Final fatty');
}
