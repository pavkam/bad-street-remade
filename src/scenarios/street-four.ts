import { bulldog } from '../game/actors/bulldog/spawn.js';
import { fatty } from '../game/actors/fatty/spawn.js';
import { gorilla } from '../game/actors/gorilla/spawn.js';
import { granny } from '../game/actors/granny/spawn.js';
import { karateGuy } from '../game/actors/karate/spawn.js';
import { mafioso } from '../game/actors/mafioso/spawn.js';
import { scalper } from '../game/actors/scalper/spawn.js';
import { fightCheckpointGuard } from './checkpoint-fight.js';
import { SpawnBehavior } from '../game/actors/action.js';
import { DEFAULT_STREET_PALETTE } from '../game/streets/appearance.js';
import type { StreetDefinition, StreetLandmark } from '../game/streets/definition.js';
import { percent } from '../game/streets/progress.js';
import type { EncounterScene } from '../game/streets/encounter.js';
import type { ScriptSequence } from '../game/scripting.js';

export const fourthStreet = {
  id: 4,
  nextId: 5,
  timeLimitSeconds: 150,
  // World units (before the margin) within which enemies act on the player.
  // From the fourth street on, enemies engage from 64 units, the longest reach.
  enemyReach: 64,
  fastMomentum: false,
  backgroundLayout: 3,
  colors: DEFAULT_STREET_PALETTE,
} as const satisfies StreetDefinition;

export type FourthStreetEntry = 'opening' | 'second-encounter' | 'final-encounter';

// Each landmark is named for the encounter it releases. The opening, the second encounter
// and the final stretch each have their own run of landmarks.
const landmarks = {
  grannyAndGorilla: { name: 'Granny and gorilla', at: percent(21.19) },
  gorillaAmbush: { name: 'Gorilla ambush', at: percent(25.42) },
  bulldogAmbush: { name: 'Bulldog ambush', at: percent(29.66) },
  secondGrannyAndGorilla: { name: 'Second granny and gorilla', at: percent(33.9) },
  lastGorillaBeforeKarate: { name: 'Last gorilla before the karate guy', at: percent(38.14) },
  karateFight: { name: 'Karate fight', at: percent(42.8) },
  bulldogAndGranny: { name: 'Bulldog and granny', at: percent(63.56) },
  marginMafioso: { name: 'Margin mafioso', at: percent(67.8) },
  bulldogAndSlowMafioso: { name: 'Bulldog and slow mafioso', at: percent(78.39) },
  fattyFight: { name: 'Fatty fight', at: percent(82.2) },
  finalGranny: { name: 'Final granny', at: percent(88.98) },
  slowMafiosoWave: { name: 'Slow mafioso wave', at: percent(93.22) },
  finalMarginMafioso: { name: 'Final margin mafioso', at: percent(95.34) },
  finalFatty: { name: 'Final fatty', at: percent(97.46) },
} as const satisfies Record<string, StreetLandmark>;

export function* playFourthStreet(
  scene: EncounterScene,
  entry: FourthStreetEntry,
): ScriptSequence<boolean> {
  yield scene.spawnPlayer('Enter the fourth street');

  if (entry === 'opening') {
    yield scene.spawn(mafioso, 'Opening rush', {
      from: 'left',
      behavior: SpawnBehavior.FastApproach,
    });
    yield scene.spawn(gorilla, 'Opening gorilla');
    yield scene.waitPast(landmarks.grannyAndGorilla);
    scene.triggerEnemyTimeouts();
    yield scene.spawn(granny, 'Granny', { from: 'right' });
    yield scene.spawn(gorilla, 'Gorilla with granny');
    yield scene.waitPast(landmarks.gorillaAmbush);
    scene.triggerEnemyTimeouts();
    yield scene.spawn(gorilla, 'Gorilla ambush');
    yield scene.waitPast(landmarks.bulldogAmbush);
    yield scene.spawn(bulldog, 'Bulldog ambush');
    yield scene.waitPast(landmarks.secondGrannyAndGorilla);
    scene.triggerEnemyTimeouts();
    yield scene.spawn(granny, 'Second granny', { from: 'right' });
    yield scene.spawn(gorilla, 'Gorilla with second granny');
    yield scene.waitPast(landmarks.lastGorillaBeforeKarate);
    scene.triggerEnemyTimeouts();
    yield scene.spawn(gorilla, 'Last gorilla before the karate guy');
    yield scene.waitPast(landmarks.karateFight);
    scene.triggerEnemyTimeouts();
    yield* fightCheckpointGuard(scene, karateGuy, {
      guard: 'Karate checkpoint guard',
      cleared: 'Clear the karate guy',
    });
    // The scalper arrives after scrolling resumes, and only then is the checkpoint earned.
    scene.resumeScrolling();
    yield scene.spawn(scalper, 'Checkpoint scalper', { behavior: SpawnBehavior.Patrol });
    scene.advanceCheckpoint();
  }

  if (entry !== 'final-encounter') {
    yield scene.spawn(granny, 'Checkpoint granny', { from: 'left' });
    do {
      yield scene.spawn(gorilla, 'Gorilla wave');
    } while (yield scene.repeatThrough(landmarks.bulldogAndGranny));

    scene.triggerEnemyTimeouts();
    yield scene.spawn(bulldog, 'Bulldog');
    yield scene.spawn(granny, 'Granny with bulldog', { from: 'left' });
    yield scene.waitPast(landmarks.marginMafioso);
    scene.triggerEnemyTimeouts();
    yield scene.spawn(mafioso, 'Margin mafioso', {
      from: 'right',
      behavior: SpawnBehavior.MarginApproach,
    });
    do {
      yield scene.spawn(mafioso, 'Mafioso wave', {
        from: 'right',
        behavior: SpawnBehavior.FastApproach,
      });
    } while (yield scene.repeatThrough(landmarks.bulldogAndSlowMafioso));

    scene.triggerEnemyTimeouts();
    yield scene.spawn(bulldog, 'Bulldog with slow mafioso');
    yield scene.spawn(mafioso, 'Slow mafioso', {
      from: 'right',
      behavior: SpawnBehavior.SlowApproach,
    });
    yield scene.waitPast(landmarks.fattyFight);
    scene.triggerEnemyTimeouts();
    scene.pauseScrolling();
    yield scene.spawn(gorilla, 'Gorilla beside the fatty');
    yield scene.spawn(fatty, 'Fatty checkpoint guard');
    yield scene.waitForEnemies(fatty, 'Clear the fatty');
    scene.resumeAtNextCheckpoint();
  }

  yield scene.spawn(scalper, 'Final scalper');
  yield scene.spawn(mafioso, 'Final rush', { from: 'right', behavior: SpawnBehavior.FastApproach });
  yield scene.waitPast(landmarks.finalGranny);
  yield scene.spawn(granny, 'Final granny', { from: 'right' });
  yield scene.waitPast(landmarks.slowMafiosoWave);
  do {
    yield scene.spawn(mafioso, 'Slow mafioso wave', {
      from: 'right',
      behavior: SpawnBehavior.SlowApproach,
    });
  } while (yield scene.repeatThrough(landmarks.finalMarginMafioso));

  yield scene.spawn(mafioso, 'Final margin mafioso', {
    from: 'right',
    behavior: SpawnBehavior.MarginApproach,
  });
  yield scene.waitPast(landmarks.finalFatty);
  yield scene.spawn(fatty, 'Final fatty');
}
