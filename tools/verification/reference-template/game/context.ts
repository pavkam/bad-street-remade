import { Flags } from './arithmetic.js';
import { Registers } from './registers.js';
import { GameState } from './state.js';
import { Memory } from '../platform/memory.js';

export class GameContext {
  readonly memory = new Memory();
  readonly registers = new Registers();
  readonly flags = new Flags();
  readonly state = new GameState(this.memory, () => this.registers.ds);
  constructor(executable?: Uint8Array) {
    if (executable) this.memory.loadModule(executable, this.registers.cs);
  }
}
