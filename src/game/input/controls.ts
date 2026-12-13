import { attractDemoChoices } from '../../data/attract-demo.js';
import { BYTE_HIGH_BIT, BYTE_MASK, requiredAt } from '../encoding.js';
import { ControlButton } from '../game-rules.js';

import type { GameComponents } from '../components.js';

export interface ControlSource {
  readActiveLowControls(device: number): number;
}
export interface ControlReading {
  mask: number;
  firePressed: boolean;
  previousFireBit: boolean;
}
/** GameInput owns this subsystem's values and operations. */
/** Composite PlayerControls state; original encodings are decoded at the format boundary. */
export interface PlayerControls {
  fireHistory: number;
  controls: number;
}
export class GameInput {
  inputDeviceChoice = 0;
  activeLowControls = 0;
  cachedKey: string | undefined;
  private demoPollsRemaining = 0;
  private heldDemoButtons = 0;
  players: PlayerControls[] = Array.from({ length: 2 }, () => ({ fireHistory: 0, controls: 0 }));

  directionConflicts: number[] = Array.from({ length: 16 }, () => 0);
  pollingParameterA = 0;
  pollingParameterB = 0;
  constructor(readonly game: GameComponents) {}
  resetDemoControls(): void {
    this.demoPollsRemaining = 0;
    this.heldDemoButtons = 0;
  }

  readDemoButtons(): number {
    if (this.demoPollsRemaining === 0) {
      const draw = this.game.randomInteger(attractDemoChoices.length);
      const gesture = requiredAt(attractDemoChoices, draw);

      this.heldDemoButtons = gesture.buttons;
      this.demoPollsRemaining = gesture.polls;
    }

    this.demoPollsRemaining--;

    return this.heldDemoButtons;
  }

  /** The history byte shifts independently from the current positive control mask. */
  readActiveControls(source: ControlSource): ControlReading {
    const activeLow = source.readActiveLowControls(this.inputDeviceChoice) & BYTE_MASK;

    this.activeLowControls = activeLow & 255;
    const mask = ~activeLow & ControlButton.All;

    requiredAt(this.players, 0).controls = mask & 255;
    requiredAt(this.players, 1).controls = mask & 255;
    const fire = (mask & ControlButton.Attack) !== 0;
    const oldFirst = requiredAt(this.players, 0).fireHistory;

    requiredAt(this.players, 0).fireHistory = ((oldFirst >>> 1) | (fire ? 128 : 0)) & 255;
    requiredAt(this.players, 1).fireHistory =
      ((requiredAt(this.players, 1).fireHistory >>> 1) | (fire ? 128 : 0)) & 255;

    return { mask, firePressed: fire, previousFireBit: (oldFirst & 1) !== 0 };
  }

  readFireHistory(source: ControlSource): {
    history: number;
    pressed: boolean;
  } {
    this.readActiveControls(source);
    const history =
      requiredAt(this.players, 0).fireHistory | requiredAt(this.players, 1).fireHistory;

    return { history, pressed: (history & BYTE_HIGH_BIT) !== 0 };
  }
}
