import { drawAttractGesture } from './attract-demo.js';
import { ControlButton } from './control-button.js';

import type { RandomInteger } from '../random.js';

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

/** Whether up and down, or left and right, are held together; the player then keeps its last move. */
export function opposingDirectionsHeld(mask: number): boolean {
  const both = (pair: number): boolean => (mask & pair) === pair;

  return (
    both(ControlButton.Up | ControlButton.Down) || both(ControlButton.Left | ControlButton.Right)
  );
}

/** What the controls need of the game: the random source of the attract demo's gestures. */
export interface GameInputContext {
  readonly randomInteger: RandomInteger;
}

/** Reads the controls each update, and keeps the buttons found held and the demo's held buttons. */
export class GameInput {
  inputDevice: InputDevice = 'keyboard';
  /** The buttons the last read found held; the keyboard updates it as keys go down and up. */
  heldButtons = 0;
  cachedKey: string | undefined;
  private demoPollsRemaining = 0;
  private heldDemoButtons = 0;
  /**
   * The buttons the last poll found held (a `ControlButton` mask) and whether Attack was among them.
   * Both players see the same buttons: the original saved one mask twice and shifted one fire sample
   * into both players' histories, and nothing wrote either copy alone (the player actor takes the
   * active player's, which is this one).
   */
  controls = 0;
  fireHeld = false;

  constructor(private readonly game: GameInputContext) {}

  /** Drop the chosen device, any buffered key, the demo controls and each player's held buttons. */
  resetForNewSession(): void {
    this.inputDevice = 'keyboard';
    this.cachedKey = undefined;
    this.resetDemoControls();

    this.controls = 0;
    this.fireHeld = false;
  }

  resetDemoControls(): void {
    this.demoPollsRemaining = 0;
    this.heldDemoButtons = 0;
  }

  readDemoButtons(): number {
    if (this.demoPollsRemaining === 0) {
      const gesture = drawAttractGesture(this.game.randomInteger);

      this.heldDemoButtons = gesture.buttons;
      this.demoPollsRemaining = gesture.polls;
    }

    this.demoPollsRemaining--;

    return this.heldDemoButtons;
  }

  /**
   * Poll the chosen device: the held buttons become the new positive mask, and fire is whether
   * Attack is among them.
   */
  readActiveControls(source: ControlSource): void {
    const mask = source.readHeldButtons(this.inputDevice) & ControlButton.All;

    this.controls = mask;
    this.fireHeld = (mask & ControlButton.Attack) !== 0;
  }

  /** Polls the device and says whether fire is down. */
  pollFire(source: ControlSource): boolean {
    this.readActiveControls(source);

    return this.isFireHeld();
  }

  /** Whether fire was down at the last poll, without polling again. */
  isFireHeld(): boolean {
    return this.fireHeld;
  }
}
