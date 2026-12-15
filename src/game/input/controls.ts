import { attractDemoChoices } from '../../data/attract-demo.js';
import { requiredAt } from '../encoding.js';
import { ControlButton } from '../game-rules.js';

import type { GameComponents } from '../components.js';

/** The controls the player chose in the menu. */
export type InputDevice = 'keyboard' | 'joystick';

/** The other device: the menu's third option switches between the two. */
export function otherInputDevice(device: InputDevice): InputDevice {
  return device === 'keyboard' ? 'joystick' : 'keyboard';
}

export interface ControlSource {
  readActiveLowControls(device: InputDevice): number;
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
/** Each player keeps the last eight fire samples in a byte: the newest enters at the top bit. */
const NEWEST_FIRE_SAMPLE = 0x80;
const PLAYER_ONE = 0;
const OLDEST_FIRE_SAMPLE = 0x01;

/** The original's conflict table holds this byte for a mask whose directions cancel. */
const DIRECTIONS_OPPOSED = 255;

/** Up with down, or left with right, held together. */
function opposesDirection(mask: number): boolean {
  const both = (pair: number): boolean => (mask & pair) === pair;

  return (
    both(ControlButton.Up | ControlButton.Down) || both(ControlButton.Left | ControlButton.Right)
  );
}

function shiftFireHistory(history: number, fire: boolean): number {
  return (history >>> 1) | (fire ? NEWEST_FIRE_SAMPLE : 0);
}

export class GameInput {
  inputDevice: InputDevice = 'keyboard';
  activeLowControls = 0;
  cachedKey: string | undefined;
  private demoPollsRemaining = 0;
  private heldDemoButtons = 0;
  players: PlayerControls[] = Array.from({ length: 2 }, () => ({ fireHistory: 0, controls: 0 }));

  /** Per direction mask, 255 where opposite directions are held together, else 0. */
  directionConflicts: number[] = Array.from({ length: ControlButton.Direction + 1 }, (_, mask) =>
    opposesDirection(mask) ? DIRECTIONS_OPPOSED : 0,
  );

  pollingParameterA = 0;
  pollingParameterB = 0;
  constructor(readonly game: GameComponents) {}

  /** Drop the chosen device, any buffered key, the demo controls and each player's held buttons. */
  resetForNewSession(): void {
    this.inputDevice = 'keyboard';
    this.cachedKey = undefined;
    this.resetDemoControls();

    for (const player of this.players) {
      player.fireHistory = 0;
      player.controls = 0;
    }
  }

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
    const activeLow = source.readActiveLowControls(this.inputDevice);

    this.activeLowControls = activeLow;
    const mask = ~activeLow & ControlButton.All;
    const fire = (mask & ControlButton.Attack) !== 0;
    const previousFireBit = (this.playerOne.fireHistory & OLDEST_FIRE_SAMPLE) !== 0;

    for (const player of this.players) {
      player.controls = mask;
      player.fireHistory = shiftFireHistory(player.fireHistory, fire);
    }

    return { mask, firePressed: fire, previousFireBit };
  }

  readFireHistory(source: ControlSource): {
    history: number;
    pressed: boolean;
  } {
    this.readActiveControls(source);
    const history = this.combinedFireHistory();

    return { history, pressed: (history & NEWEST_FIRE_SAMPLE) !== 0 };
  }

  /** Whether the newest fire sample of either player is down, without polling again. */
  isFireHeld(): boolean {
    return (this.combinedFireHistory() & NEWEST_FIRE_SAMPLE) !== 0;
  }

  private get playerOne(): PlayerControls {
    return requiredAt(this.players, PLAYER_ONE);
  }

  /** Both players' fire samples together: a button held by either counts. */
  private combinedFireHistory(): number {
    return this.players.reduce((history, player) => history | player.fireHistory, 0);
  }
}
