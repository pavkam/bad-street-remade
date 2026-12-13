import { ninthStreet, type NinthStreetEntry, playNinthStreet } from '../../scenarios/level-nine.js';
import type { GameComponents } from '../components.js';
import type { ScriptSequence } from '../scripting.js';
import { Level, type LevelScrollGate } from './level.js';

export { ninthStreet as LEVEL_NINE_DEFINITION };
export type LevelNineCheckpoint = NinthStreetEntry;

export class LevelNine extends Level {
  constructor(
    game: GameComponents,
    readonly entryCheckpoint: NinthStreetEntry,
    scrollGate: LevelScrollGate,
  ) {
    super(game, ninthStreet, scrollGate);
  }

  protected override execute(): ScriptSequence<boolean> {
    return playNinthStreet(this, this.entryCheckpoint);
  }
}
