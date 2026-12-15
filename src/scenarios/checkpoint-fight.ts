import type { SpawnPreset } from '../game/entities/spawn-presets.js';
import type { EncounterScene } from '../game/streets/encounter.js';
import type { ScriptSequence } from '../game/scripting.js';

/**
 * A checkpoint fight: the street stops scrolling, one guard steps in, and the fight lasts until
 * every enemy of the guard's kind is beaten. The caller decides what happens just before (which
 * leftovers time out) and just after (when scrolling resumes and the checkpoint is earned).
 */
export function* fightCheckpointGuard(
  scene: EncounterScene,
  guard: SpawnPreset,
  labels: { guard: string; cleared: string },
): ScriptSequence<boolean> {
  scene.pauseScrolling();
  yield scene.spawn(guard, labels.guard);
  yield scene.waitForEnemies(guard, labels.cleared);
}
