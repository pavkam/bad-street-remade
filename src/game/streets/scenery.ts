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

/** The column that holds the background at a checkpoint of a street. */
export function endColumnOf(scenery: StreetScenery, checkpoint: number): number {
  return scenery.checkpoints[checkpoint]?.endColumn ?? scenery.endColumn;
}
