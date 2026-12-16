// A street of its own, written from docs/authoring-streets.md: the brick rowhouses' picture and
// restart points, a palette of its own, a ninety-second limit, and the Lurker (lurker.ts) as its
// cast. Where it stands in the order is the caller's: a test puts it eleventh, the page first.
import { mafioso } from '../../game/actors/mafioso/spawn.js';
import type { ActorFamily } from '../../game/actors/families.js';
import type { EnemyCast } from '../../game/entities/entry.js';
import { Ink } from '../../game/rendering/raster/sprite-colours.js';
import type { StreetPalette } from '../../game/streets/appearance.js';
import type {
  StreetCheckpoint,
  StreetDefinition,
  StreetLandmark,
  StreetScenario,
} from '../../game/streets/definition.js';
import type { EncounterScene } from '../../game/streets/encounter.js';
import { percent } from '../../game/streets/progress.js';
import type { ScriptSequence } from '../../game/scripting.js';
import { BRICK_ROWHOUSES } from '../../scenarios/sceneries.js';
import {
  arriveAt,
  fromRight,
  playFrom,
  rushFromRight,
  type Stretch,
} from '../../scenarios/street-beats.js';
import { LURKER_PRESET } from './lurker.js';

export type LurkerStreetEntry = Extract<StreetCheckpoint, 'opening' | 'second-encounter'>;

const palette = {
  primary: Ink.lightCyan,
  secondary: Ink.lightGrey,
  backdrop: Ink.darkGrey,
} as const satisfies StreetPalette;

/** The street as a definition; `id` and `nextId` place it in a registry. */
export function lurkerStreet(id: number, nextId: number): StreetDefinition {
  return {
    id,
    nextId,
    timeLimitSeconds: 90,
    enemyReach: 60,
    fastMomentum: false,
    strikes: { family: 'combination', sweep: true },
    scenery: BRICK_ROWHOUSES,
    colors: palette,
  };
}

const landmarks = {
  first: { name: 'First lurker', at: percent(20) },
  second: { name: 'Second lurker pair', at: percent(45) },
  restartFight: { name: 'Restart fight', at: percent(60) },
  last: { name: 'Last lurkers', at: percent(85) },
} as const satisfies Record<string, StreetLandmark>;

/** The street's scenario, for a Lurker family (the pictures it needs are decoded by the caller). */
export function lurkerStreetScenario(
  lurkers: ActorFamily,
  id: number,
  nextId: number,
): StreetScenario {
  const spawn = lurkers.spawns[LURKER_PRESET];

  if (spawn === undefined) {
    throw new Error('The family has no lurker preset');
  }

  const lurker: EnemyCast = { entries: { right: spawn } };

  const opening: Stretch = function* (scene) {
    yield scene.spawn(lurker, 'Lone lurker', fromRight);
    yield* arriveAt(scene, landmarks.first);
    yield scene.spawn(lurker, 'First lurker', fromRight);
    yield scene.spawn(mafioso, 'Escort', rushFromRight);
    yield* arriveAt(scene, landmarks.second);
    yield scene.spawn(lurker, 'Second pair lurker', fromRight);
    yield* arriveAt(scene, landmarks.restartFight);
    scene.pauseScrolling();
    yield scene.spawn(lurker, 'Guard lurker', fromRight);
    yield scene.waitForEnemies(lurker, 'Guard gone');
    scene.resumeAtNextCheckpoint();
  };

  const secondEncounter: Stretch = function* (scene) {
    yield scene.spawn(lurker, 'Late lurker', fromRight);
    yield scene.spawn(mafioso, 'Late mafioso', rushFromRight);
    yield* arriveAt(scene, landmarks.last);
    yield scene.spawn(lurker, 'Last lurker', fromRight);
  };

  return {
    definition: lurkerStreet(id, nextId),
    *play(scene: EncounterScene, entry: StreetCheckpoint): ScriptSequence<boolean> {
      yield scene.spawnPlayer('Enter the lurker street');
      yield* playFrom(scene, entry as LurkerStreetEntry, {
        opening,
        'second-encounter': secondEncounter,
      });
    },
  };
}
