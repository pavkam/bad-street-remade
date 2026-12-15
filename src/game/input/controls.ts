import { drawAttractGesture } from './attract-demo.js';
import { ButtonSet } from './control-button.js';

import type { RandomInteger } from '../random.js';

/** The controls the player chose in the menu. */
export type InputDevice = 'keyboard' | 'joystick';

/** The other device: the menu's third option switches between the two. */
export function otherInputDevice(device: InputDevice): InputDevice {
  return device === 'keyboard' ? 'joystick' : 'keyboard';
}

/** Where the controls come from. The keyboard serves both menu choices. */
export interface ControlSource {
  /** The buttons held right now. */
  readHeldButtons(device: InputDevice): ButtonSet;
}

/** What the controls need of the game: the random source of the attract demo's gestures. */
export interface GameInputContext {
  readonly randomInteger: RandomInteger;
}

/** Reads the controls each update, and keeps the buttons found held and the demo's held buttons. */
export class GameInput {
  inputDevice: InputDevice = 'keyboard';
  /**
   * The buttons held down right now: the keyboard updates it the moment a key goes down or up, so it
   * can change between two polls. `controls` is what the last poll found.
   */
  heldButtons = ButtonSet.none;
  cachedKey: string | undefined;
  private demoPollsRemaining = 0;
  private heldDemoButtons = ButtonSet.none;
  /**
   * The buttons the last poll found held. Both players see the same buttons: the original saved one
   * mask twice and shifted one fire sample into both players' histories, and nothing wrote either
   * copy alone (the player actor takes the active player's, which is this one).
   */
  controls = ButtonSet.none;

  constructor(private readonly game: GameInputContext) {}

  /** Drop the chosen device, any buffered key, the demo controls and each player's held buttons. */
  resetForNewSession(): void {
    this.inputDevice = 'keyboard';
    this.cachedKey = undefined;
    this.resetDemoControls();

    this.controls = ButtonSet.none;
  }

  resetDemoControls(): void {
    this.demoPollsRemaining = 0;
    this.heldDemoButtons = ButtonSet.none;
  }

  readDemoButtons(): ButtonSet {
    if (this.demoPollsRemaining === 0) {
      const gesture = drawAttractGesture(this.game.randomInteger);

      this.heldDemoButtons = gesture.buttons;
      this.demoPollsRemaining = gesture.polls;
    }

    this.demoPollsRemaining--;

    return this.heldDemoButtons;
  }

  /**
   * Poll the chosen device: the buttons it finds held become `controls`.
   */
  readActiveControls(source: ControlSource): void {
    this.controls = source.readHeldButtons(this.inputDevice);
  }

  /** Polls the device and says whether fire is down. */
  pollFire(source: ControlSource): boolean {
    this.readActiveControls(source);

    return this.isFireHeld();
  }

  /** Whether fire was down at the last poll, without polling again. */
  isFireHeld(): boolean {
    return this.controls.attack;
  }
}
