// A street written from docs/authoring-streets.md alone, to see whether the guide is enough: the grey
// stoops' picture and restart points, a palette of its own, a minute on the clock and no enemy, so a
// player who only walks right reaches the end gate. Where it stands in the order is the caller's.
import { Ink } from '../../game/rendering/raster/sprite-colours.js';
import type { StreetPalette } from '../../game/streets/appearance.js';
import type {
  StreetCheckpoint,
  StreetDefinition,
  StreetLandmark,
  StreetScenario,
} from '../../game/streets/definition.js';
import type { EncounterScene } from '../../game/streets/encounter.js';
import type { EnemyCast } from '../../game/entities/entry.js';
import { percent } from '../../game/streets/progress.js';
import type { ScriptSequence } from '../../game/scripting.js';
import { GREY_STOOPS } from '../../scenarios/sceneries.js';
import { arriveAt, playFrom, type Stretch } from '../../scenarios/street-beats.js';

export type PromenadeEntry = Extract<StreetCheckpoint, 'opening' | 'second-encounter'>;

const palette = {
  primary: Ink.lightGreen,
  secondary: Ink.lightGrey,
  backdrop: Ink.darkGrey,
} as const satisfies StreetPalette;

/** The street as a definition; `id` and `nextId` place it in a registry. */
export function promenadeStreet(id: number, nextId: number): StreetDefinition {
  return {
    id,
    nextId,
    timeLimitSeconds: 60,
    enemyReach: 60,
    fastMomentum: false,
    strikes: { family: 'combination', sweep: true },
    scenery: GREY_STOOPS,
    colors: palette,
  };
}

const landmarks = {
  halfway: { name: 'Halfway', at: percent(50) },
} as const satisfies Record<string, StreetLandmark>;

function openingWith(enemy: EnemyCast | undefined): Stretch {
  return function* (scene) {
    if (enemy) {
      yield scene.spawn(enemy, 'Stomper', { from: 'right' });
    }

    yield* arriveAt(scene, landmarks.halfway);
  };
}

/** The second stretch has nothing to do either: the street ends when the generator has returned and the camera is at the gate. */
const secondEncounter: Stretch = function* () {
  // No yield: a stretch of a street with no enemy is over at once.
};

/** The street's scenario. */
export function promenadeScenario(id: number, nextId: number, enemy?: EnemyCast): StreetScenario {
  return {
    definition: promenadeStreet(id, nextId),
    *play(scene: EncounterScene, entry: StreetCheckpoint): ScriptSequence<boolean> {
      yield scene.spawnPlayer('Enter the promenade');
      yield* playFrom(scene, entry as PromenadeEntry, {
        opening: openingWith(enemy),
        'second-encounter': secondEncounter,
      });
    },
  };
}
