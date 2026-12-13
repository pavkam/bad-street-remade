import { firstStreet, type FirstStreetEntry, playFirstStreet } from '../../scenarios/level-one.js';
import type { GameComponents } from '../components.js';
import type { ScriptSequence } from '../scripting.js';
import { Level, type LevelScrollGate } from './level.js';

export { firstStreet as LEVEL_ONE_DEFINITION };
export type LevelOneCheckpoint = FirstStreetEntry;

export class LevelOne extends Level {
  constructor(
    game: GameComponents,
    readonly entryCheckpoint: FirstStreetEntry,
    scrollGate: LevelScrollGate,
  ) {
    super(game, firstStreet, scrollGate);
  }

  protected override execute(): ScriptSequence<boolean> {
    return playFirstStreet(this, this.entryCheckpoint);
  }
}
