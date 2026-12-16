import type { StreetCheckpoint } from './definition.js';

/** Where a street restarts: the checkpoint and the world column its first visible column is. */
export interface SceneryCheckpoint {
  readonly name: StreetCheckpoint;
  readonly firstColumn: number;
  /** Seconds taken off the street's time limit when a stage starts at this restart point. */
  readonly timePenaltySeconds: number;
  /** The column that holds the background when it is not the street's `endColumn`. */
  readonly endColumn?: number;
}

/**
 * What a street shows and how far it scrolls, stated once by the street: the picture it draws, the
 * world column its end gate holds the background at, and its checkpoints in the order the player
 * earns them (the first is the opening). Columns are world columns of 8 units. The picture's own
 * manifest (assets/graphics/panoramas) states the same columns for the artwork tools, and entering a
 * street checks that the two agree.
 */
export interface StreetScenery {
  /** The name of the picture under assets/graphics/panoramas, such as 'grey-stoops'. */
  readonly panorama: string;
  readonly endColumn: number;
  readonly checkpoints: readonly SceneryCheckpoint[];
}

/**
 * A restart point after a street's last listed one that the street can still be entered at, from
 * its opening and with this many seconds off the clock. A life lost while the clear delay runs
 * takes the player on to the next street with the restart point they had reached on the one they won.
 */
export interface UnlistedRestartPoint {
  readonly timePenaltySeconds: number;
}

/**
 * How a stage starts at the player's restart point `checkpoint`: the listed checkpoint it opens as
 * and the seconds it takes off the clock; undefined for a restart point the street cannot be
 * entered at.
 */
export function restartAt(
  street: {
    readonly scenery: StreetScenery;
    readonly unlistedRestartPoint?: UnlistedRestartPoint | undefined;
  },
  checkpoint: number,
): { index: number; opens: SceneryCheckpoint; timePenaltySeconds: number } | undefined {
  const { scenery, unlistedRestartPoint: unlisted } = street;
  const listed = scenery.checkpoints[checkpoint];

  if (listed) {
    return { index: checkpoint, opens: listed, timePenaltySeconds: listed.timePenaltySeconds };
  }

  const opening = scenery.checkpoints[0];

  if (
    opening === undefined ||
    unlisted === undefined ||
    checkpoint !== scenery.checkpoints.length
  ) {
    return undefined;
  }

  return { index: 0, opens: opening, timePenaltySeconds: unlisted.timePenaltySeconds };
}

/** The column that holds the background at a checkpoint of a street. */
export function endColumnOf(scenery: StreetScenery, checkpoint: number): number {
  return scenery.checkpoints[checkpoint]?.endColumn ?? scenery.endColumn;
}
