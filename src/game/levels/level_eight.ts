import {
  eighthStreet,
  type EighthStreetEntry,
  playEighthStreet,
} from '../../scenarios/level-eight.js';
import type { GameComponents } from '../components.js';
import type { ScriptSequence } from '../scripting.js';
import { Level, type LevelScrollGate } from './level.js';

export { eighthStreet as LEVEL_EIGHT_DEFINITION };
export type LevelEightCheckpoint = EighthStreetEntry;

export class LevelEight extends Level {
  constructor(
    game: GameComponents,
    readonly entryCheckpoint: EighthStreetEntry,
    scrollGate: LevelScrollGate,
  ) {
    super(game, eighthStreet, scrollGate);
  }

  protected override execute(): ScriptSequence<boolean> {
    return playEighthStreet(this, this.entryCheckpoint);
  }
}
