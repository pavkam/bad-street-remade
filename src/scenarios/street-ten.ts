import { cast } from './cast.js';
import { fightCheckpointGuard } from './checkpoint-fight.js';
import { SpawnBehavior } from '../game/actors/action.js';
import { DEFAULT_STREET_PALETTE } from '../game/streets/appearance.js';
import type { StreetDefinition, StreetLandmark } from '../game/streets/definition.js';
import { percent } from '../game/streets/progress.js';
import type { EncounterScene } from '../game/streets/encounter.js';
import type { ScriptSequence } from '../game/scripting.js';

/**
 * Variant 10 ends the original progression by looping back to variant 6. The stage number shown
 * to the player keeps counting while the content variant repeats.
 */
export const tenthStreet = {
  id: 10,
  nextId: 6,
  timeLimitSeconds: 150,
  // Pixels (before the margin) within which enemies act on the player.
  // From the fourth street on, enemies engage from 32 pixels, the longest reach.
  enemyReach: 32,
  fastMomentum: true,
  backgroundLayout: 4,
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

export function* playTenthStreet(
  scene: EncounterScene,
  entry: TenthStreetEntry,
): ScriptSequence<boolean> {
  yield scene.spawnPlayer('Enter the tenth street');

  if (entry === 'opening') {
    yield scene.spawn(cast.leftFacingMafioso, 'Opening mafioso', SpawnBehavior.RepeatedApproach);
    yield scene.spawn(cast.leftFacingGranny, 'Opening granny');
    yield scene.waitPast(landmarks.basketBaller);
    scene.triggerEnemyTimeouts();
    yield scene.spawn(cast.basketBaller, 'Basket baller');
    do {
      yield scene.spawn(
        cast.leftFacingMafioso,
        'Margin mafioso wave',
        SpawnBehavior.MarginApproach,
      );
    } while (yield scene.repeatThrough(landmarks.motorcyclistFight));

    yield* fightCheckpointGuard(scene, cast.motorcyclist, {
      guard: 'Checkpoint motorcyclist',
      cleared: 'Clear the motorcyclist',
    });
    // The scalper arrives after scrolling resumes, and only then is the checkpoint earned.
    scene.resumeScrolling();
    yield scene.spawn(cast.scalper, 'Checkpoint scalper');
    scene.advanceCheckpoint();
  }

  if (entry !== 'final-encounter') {
    yield scene.waitPast(landmarks.motorcyclistWave);
    scene.triggerEnemyTimeouts();
    do {
      yield scene.spawn(cast.motorcyclist, 'Motorcyclist wave');
    } while (yield scene.repeatThrough(landmarks.basketBallerFight));

    scene.pauseScrolling();
    yield scene.spawn(cast.leftFacingMafioso, 'Margin mafioso', SpawnBehavior.MarginApproach);
    yield scene.spawn(cast.leftFacingMafioso, 'Repeated mafioso', SpawnBehavior.RepeatedApproach);
    yield scene.spawn(cast.basketBaller, 'Basket baller checkpoint guard');
    yield scene.waitForEnemies(cast.basketBaller, 'Clear the basket baller');
    // Stragglers time out after scrolling resumes, and the checkpoint is earned last.
    scene.resumeScrolling();
    scene.triggerEnemyTimeouts();
    scene.advanceCheckpoint();
  }

  yield scene.spawn(cast.leftFacingMafioso, 'Final mafioso', SpawnBehavior.RepeatedApproach);
  yield scene.spawn(cast.leftFacingGranny, 'Final granny');
  do {
    yield scene.spawn(cast.motorcyclist, 'Motorcyclist wave');
  } while (yield scene.repeatThrough(landmarks.motorcyclistFinale));

  yield scene.spawn(cast.basketBaller, 'Final basket baller');
  yield scene.spawn(cast.fatty, 'Final fatty');
  yield scene.spawn(
    cast.leftFacingMafioso,
    'Final repeated mafioso',
    SpawnBehavior.RepeatedApproach,
  );
  yield scene.spawn(cast.leftFacingMafioso, 'Final margin mafioso', SpawnBehavior.MarginApproach);
  yield scene.spawn(cast.motorcyclist, 'First closing motorcyclist');
  yield scene.spawn(cast.motorcyclist, 'Second closing motorcyclist');
}
