import type { EncounterContext } from './encounter.js';
import type { StreetDefinition, StreetScenario } from './definition.js';
import { Encounter } from './encounter.js';
import { Ink } from '../rendering/raster/sprite-colours.js';

/** Street zero precedes the first playable street; it has no encounter script. */
const STARTUP_STREET_DEFINITION = {
  id: 0,
  nextId: 1,
  timeLimitSeconds: 0,
  enemyReach: 0,
  fastMomentum: false,
  // Never entered: the street before the first has no picture of its own, so it names the first's.
  scenery: {
    panorama: 'grey-stoops',
    endColumn: 116,
    checkpoints: [{ name: 'opening', firstColumn: 0, timePenaltySeconds: 0 }],
  },
  colors: {
    primary: Ink.magenta,
    secondary: Ink.lightGrey,
    backdrop: Ink.lightCyan,
  },
} as const satisfies StreetDefinition;

/** A street's time limit counts down from a whole number of tens of seconds (the clock panel's unit). */
const TIME_LIMIT_STEP_SECONDS = 10;

/**
 * The streets a game can play and how they follow one another. Progression is the `nextId` of
 * each definition, so a registry with one more scenario (and an earlier street pointing at it)
 * has one more level.
 */
export class StreetRegistry {
  /** Throws a RangeError for a street whose time limit is not a multiple of ten seconds. */
  constructor(private readonly scenarios: readonly StreetScenario[]) {
    for (const { definition } of scenarios) {
      if (definition.timeLimitSeconds % TIME_LIMIT_STEP_SECONDS !== 0) {
        throw new RangeError(
          `Street ${String(definition.id)} has a time limit of ${String(definition.timeLimitSeconds)} seconds; it must be a multiple of ${String(TIME_LIMIT_STEP_SECONDS)}`,
        );
      }
    }
  }

  get definitions(): readonly StreetDefinition[] {
    return this.scenarios.map((scenario) => scenario.definition);
  }

  /** Return the authored definition itself, without a second configuration table. */
  definition(streetId: number): StreetDefinition {
    if (streetId === STARTUP_STREET_DEFINITION.id) {
      return STARTUP_STREET_DEFINITION;
    }

    const found = this.definitions.find((level) => level.id === streetId);

    if (!found) {
      throw new RangeError(`Unknown street ${String(streetId)}`);
    }

    return found;
  }

  /** Build the encounter that plays street `streetId` from the restart point earned at `checkpointIndex`. */
  create(game: EncounterContext, streetId: number, checkpointIndex: number): Encounter | null {
    const scenario = this.scenarios.find(({ definition }) => definition.id === streetId);
    const checkpoint = scenario?.definition.scenery.checkpoints[checkpointIndex];

    if (!scenario || !checkpoint) {
      return null;
    }

    return new Encounter(game, scenario, checkpoint.name);
  }
}
