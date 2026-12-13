import { playSixthStreet, sixthStreet, type SixthStreetEntry } from '../../scenarios/level-six.js';
import type { GameComponents } from '../components.js';
import type { ScriptSequence } from '../scripting.js';
import { Level, type LevelScrollGate } from './level.js';

export { sixthStreet as LEVEL_SIX_DEFINITION };
export type LevelSixCheckpoint = SixthStreetEntry;

export class LevelSix extends Level {
  constructor(
    game: GameComponents,
    readonly entryCheckpoint: SixthStreetEntry,
    scrollGate: LevelScrollGate,
  ) {
    super(game, sixthStreet, scrollGate);
  }

  protected override execute(): ScriptSequence<boolean> {
    return playSixthStreet(this, this.entryCheckpoint);
  }
}
