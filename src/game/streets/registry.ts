import type { EncounterContext } from './encounter.js';
import type { StreetDefinition, StreetScenario } from './definition.js';
import { Encounter } from './encounter.js';
import { restartAt } from './scenery.js';
import { Ink } from '../rendering/palette.js';
import { hudLayout } from '../ui/hud-layout.js';
import { DECIMAL_BASE } from '../encoding.js';

/** Street zero precedes the first playable street; it has no encounter script. */
const STARTUP_STREET_DEFINITION = {
  id: 0,
  nextId: 1,
  timeLimitSeconds: 0,
  enemyReach: 0,
  fastMomentum: false,
  strikes: undefined,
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

/** The longest time limit the clock panel can show: all its digit cells at nine. */
const LONGEST_TIME_LIMIT_SECONDS = DECIMAL_BASE ** hudLayout.timer.digits - 1;

/**
 * The streets a game can play and how they follow one another. Progression is the `nextId` of
 * each definition, so a registry with one more scenario (and an earlier street pointing at it)
 * has one more level.
 */
export class StreetRegistry {
  /** Throws a RangeError for a street whose time limit the clock cannot count or the panel cannot show. */
  constructor(private readonly scenarios: readonly StreetScenario[]) {
    for (const { definition } of scenarios) {
      const { id, timeLimitSeconds } = definition;

      // The startup street (0) is never played and has no limit.
      if (
        id !== STARTUP_STREET_DEFINITION.id &&
        (!Number.isInteger(timeLimitSeconds) ||
          timeLimitSeconds < 1 ||
          timeLimitSeconds > LONGEST_TIME_LIMIT_SECONDS)
      ) {
        throw new RangeError(
          `Street ${String(id)} has a time limit of ${String(timeLimitSeconds)} seconds; the clock counts whole seconds from 1 to ${String(LONGEST_TIME_LIMIT_SECONDS)}`,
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
    const restart = scenario && restartAt(scenario.definition, checkpointIndex);

    if (!scenario || !restart) {
      return null;
    }

    return new Encounter(game, scenario, restart.opens.name);
  }
}
