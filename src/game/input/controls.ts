import { attractDemoChoices } from '../../data/attract-demo.js';
import { requiredAt } from '../encoding.js';

import type { GameComponents } from '../components.js';

const DIRECTION_BUTTONS = { Up: 1, Down: 2, Left: 4, Right: 8 } as const;

const ATTACK_BUTTON = 16;

const DIRECTION_MASK =
  DIRECTION_BUTTONS.Up | DIRECTION_BUTTONS.Down | DIRECTION_BUTTONS.Left | DIRECTION_BUTTONS.Right;

/** The five buttons as bits of a control mask, and the masks that group them. */
export const ControlButton = {
  ...DIRECTION_BUTTONS,
  Attack: ATTACK_BUTTON,
  Horizontal: DIRECTION_BUTTONS.Left | DIRECTION_BUTTONS.Right,
  Direction: DIRECTION_MASK,
  All: DIRECTION_MASK | ATTACK_BUTTON,
} as const;

/** The controls the player chose in the menu. */
export type InputDevice = 'keyboard' | 'joystick';

/** The other device: the menu's third option switches between the two. */
export function otherInputDevice(device: InputDevice): InputDevice {
  return device === 'keyboard' ? 'joystick' : 'keyboard';
}

/** Where the controls come from. The keyboard serves both menu choices. */
export interface ControlSource {
  /** The buttons held right now, as a `ControlButton` mask (a set bit is a pressed button). */
  readHeldButtons(device: InputDevice): number;
}
/** One player's held buttons (a `ControlButton` mask) and the last eight fire samples. */
export interface PlayerControls {
  fireHistory: number;
  controls: number;
}
/** Each player keeps the last eight fire samples in a byte: the newest enters at the top bit. */
const NEWEST_FIRE_SAMPLE = 0x80;

/** Whether up and down, or left and right, are held together; the player then keeps its last move. */
export function opposingDirectionsHeld(mask: number): boolean {
  const both = (pair: number): boolean => (mask & pair) === pair;

  return (
    both(ControlButton.Up | ControlButton.Down) || both(ControlButton.Left | ControlButton.Right)
  );
}

function shiftFireHistory(history: number, fire: boolean): number {
  return (history >>> 1) | (fire ? NEWEST_FIRE_SAMPLE : 0);
}

/** Reads the controls each update, and keeps each player's fire history and the demo's held buttons. */
export class GameInput {
  inputDevice: InputDevice = 'keyboard';
  /** The buttons the last read found held; the keyboard updates it as keys go down and up. */
  heldButtons = 0;
  cachedKey: string | undefined;
  private demoPollsRemaining = 0;
  private heldDemoButtons = 0;
  players: PlayerControls[] = Array.from({ length: 2 }, () => ({ fireHistory: 0, controls: 0 }));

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

  /**
   * Poll the chosen device: every player's held buttons become the new positive mask, and each
   * fire history shifts in whether Attack is down (independently of the mask).
   */
  readActiveControls(source: ControlSource): void {
    const mask = source.readHeldButtons(this.inputDevice) & ControlButton.All;

    const fire = (mask & ControlButton.Attack) !== 0;

    for (const player of this.players) {
      player.controls = mask;
      player.fireHistory = shiftFireHistory(player.fireHistory, fire);
    }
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

  /** Both players' fire samples together: a button held by either counts. */
  private combinedFireHistory(): number {
    return this.players.reduce((history, player) => history | player.fireHistory, 0);
  }
}
