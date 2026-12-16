import { DECIMAL_BASE } from '../encoding.js';
import type { ScriptSequence } from '../scripting.js';
import { hudLayout } from '../ui/hud-layout.js';
import type { EncounterScene } from './encounter.js';

export type ScrollGate = 'scrolling' | 'encounter-paused' | 'background-held';

/** The strikes of a stage: the attack and the forward-plus-attack of a family of the player's moves. */
export type StrikeFamily = 'combination' | 'repeated' | 'rising' | 'heldLinked' | 'jumpKick';

/** What the player's attack buttons do on a street. */
export interface StreetStrikes {
  readonly family: StrikeFamily;
  /** Whether the street lets the player sweep (the attack button with left held). */
  readonly sweep: boolean;
}

/**
 * A restart point of a street and the stretch of it that follows: what happens from here until the
 * next restart point. A stage that restarts at a checkpoint plays its stretch and every later one.
 */
export interface Checkpoint {
  /** Where along the street the first visible column lies, as a percent of its length; the opening is 0. */
  readonly at?: number;
  /** Seconds taken off the street's time limit when a stage starts at this restart point. */
  readonly timePenaltySeconds?: number;
  /** Where the end gate holds the picture when it is not the street's end, as a percent of its length. */
  readonly gate?: number;
  readonly play: (scene: EncounterScene) => ScriptSequence<boolean>;
}

/** A street: everything about it, in one value. */
export interface Street {
  readonly id: number;
  readonly nextId: number;
  readonly timeLimitSeconds: number;
  /** How close the player must be, before the margin, for an enemy of this street to act on it, in world units. */
  readonly enemyReach: number;
  /**
   * Whether the player's jump momentum decays faster on this street (`GameParameters.jump.momentumDecay`:
   * 3 an update instead of 2), so a running jump carries less far. It does not touch enemies.
   */
  readonly fastMomentum?: boolean;
  /**
   * The strikes the player has here; undefined on a street where the attack buttons only recover
   * or react (the startup street). Stated on every street, so that one cannot be left out by mistake.
   */
  readonly strikes: StreetStrikes | undefined;
  /** The picture it draws (its name under assets/graphics/panoramas); its width is the street's length. */
  readonly panorama: string;
  /** Its restart points in the order the player earns them; the first is the opening. */
  readonly checkpoints: readonly Checkpoint[];
  /**
   * For a street that a player can enter with one restart point more than it lists (the number is
   * the player's, and can come from the street before): the stage then opens as the opening does,
   * with this penalty. A street without it refuses such an entry.
   */
  readonly unlistedRestartPoint?: { readonly timePenaltySeconds: number };
}

/** How a stage of `street` starts for a player at restart point `checkpoint`; undefined if it cannot. */
export function restartAt(
  street: Street,
  checkpoint: number,
): { index: number; opens: Checkpoint; timePenaltySeconds: number } | undefined {
  const listed = street.checkpoints[checkpoint];

  if (listed) {
    return { index: checkpoint, opens: listed, timePenaltySeconds: listed.timePenaltySeconds ?? 0 };
  }

  const opening = street.checkpoints[0];
  const unlisted = street.unlistedRestartPoint;

  if (!opening || !unlisted || checkpoint !== street.checkpoints.length) {
    return undefined;
  }

  return { index: 0, opens: opening, timePenaltySeconds: unlisted.timePenaltySeconds };
}

/** The longest time limit the clock panel can show: all its digit cells at nine. */
const LONGEST_TIME_LIMIT_SECONDS = DECIMAL_BASE ** hudLayout.timer.digits - 1;

/** Street zero precedes the first playable street; it is never entered. */
const STARTUP_STREET = {
  id: 0,
  nextId: 1,
  timeLimitSeconds: 0,
  enemyReach: 0,
  fastMomentum: false,
  strikes: undefined,
  // The street before the first has no picture of its own, so it names the first's.
  panorama: 'grey-stoops',
  checkpoints: [
    {
      *play() {
        // Never played: the stage starts at a street of the list.
      },
    },
  ],
} as const satisfies Street;

/**
 * A street as its author states it. Throws a RangeError for a street whose time limit the clock
 * cannot count or the panel cannot show.
 */
export function street(spec: Street): Street {
  const { id, timeLimitSeconds } = spec;

  if (
    !Number.isInteger(timeLimitSeconds) ||
    timeLimitSeconds < 1 ||
    timeLimitSeconds > LONGEST_TIME_LIMIT_SECONDS
  ) {
    throw new RangeError(
      `Street ${String(id)} has a time limit of ${String(timeLimitSeconds)} seconds; the clock counts whole seconds from 1 to ${String(LONGEST_TIME_LIMIT_SECONDS)}`,
    );
  }

  return spec;
}

/** The street with this id among `streets`. Progression is each street's `nextId`. */
export function streetById(streets: readonly Street[], id: number): Street {
  if (id === STARTUP_STREET.id) {
    return STARTUP_STREET;
  }

  const found = streets.find((candidate) => candidate.id === id);

  if (!found) {
    throw new RangeError(`Unknown street ${String(id)}`);
  }

  return found;
}
