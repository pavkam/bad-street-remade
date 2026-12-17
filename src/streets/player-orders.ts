import type { Button } from '../keyboard/index.js';
import { NO_ORDER } from '../units/action.js';
import { Facing } from '../units/facing.js';
import {
  type ActionClass,
  Crouch,
  ForwardThrow,
  Idle,
  Land,
  RunningJump,
  StandingJump,
  Walk,
} from '../units/player/actions/index.js';
import { Death, HeavyKnockdown, SlidingKnockdown } from '../units/player/reactions/index.js';
import type { PlayerOrder, PlayerOrders } from '../units/player/index.js';
import type { StreetAttacks } from './index.js';
import type { Street } from './street.js';

type Buttons = ReadonlySet<Button>;

/** Who holds the buttons: a person at the keyboard, or the demo's player. */
export interface Controls {
  /** The buttons held for this update. */
  readButtons(): Buttons;
  /**
   * Whether a person holds them: keys held against each other keep the player's last move, and an attack
   * turned away from the player's facing is mirrored. The demo's buttons are used as they are.
   */
  readonly heldByPlayer: boolean;
}

/** The order the buttons are named in, so that a set has one name. */
const BUTTON_ORDER: readonly Button[] = ['up', 'down', 'left', 'right', 'attack'];

/**
 * Turns the buttons held into what the player is asked to do: the attack button picks one of the
 * attacks of the street being played, and the directions alone move him, on every street the same way.
 */
export class ButtonOrders implements PlayerOrders {
  constructor(
    private readonly controls: Controls,
    private readonly street: () => Pick<Street, 'attacks'>,
  ) {}

  current(facing: Facing): PlayerOrder | undefined {
    const buttons = this.controls.readButtons();

    if (!this.controls.heldByPlayer) {
      return this.orderOf(buttons);
    }

    if (opposing(buttons)) {
      return undefined;
    }

    return this.orderOf(
      buttons.has('attack') && facing !== Facing.Right ? mirrored(buttons) : buttons,
    );
  }

  private orderOf(buttons: Buttons): PlayerOrder {
    const name = nameOf(buttons);
    // The karate guy's blast follows any order but to crouch.
    const allowsLinkedFollowup = !(buttons.size === 1 && buttons.has('down'));

    if (buttons.has('attack')) {
      return {
        action: attackOf(buttons, this.street().attacks),
        identity: { kind: 'order', name, turned: nameOf(mirrored(buttons)) },
        allowsLinkedFollowup,
      };
    }

    const facing = facingOf(buttons);

    return {
      action: movementOf(buttons),
      identity: { kind: 'order', name, turned: name },
      allowsLinkedFollowup,
      ...(facing === undefined ? {} : { facingOnRefresh: facing }),
    };
  }
}

/** Whether up and down, or left and right, are held together; the player then keeps its last move. */
export function opposing(buttons: Buttons): boolean {
  return (
    (buttons.has('up') && buttons.has('down')) || (buttons.has('left') && buttons.has('right'))
  );
}

/** The buttons with left for right and right for left. */
function mirrored(buttons: Buttons): Buttons {
  const opposite: Partial<Record<Button, Button>> = { left: 'right', right: 'left' };

  return new Set([...buttons].map((button) => opposite[button] ?? button));
}

function nameOf(buttons: Buttons): string {
  return buttons.size === 0
    ? NO_ORDER.name
    : BUTTON_ORDER.filter((button) => buttons.has(button)).join('+');
}

/** The way the held directions turn the player, if any; an attack turns nobody. */
function facingOf(buttons: Buttons): Facing | undefined {
  if (buttons.has('left')) {
    return Facing.Left;
  }

  return buttons.has('right') ? Facing.Right : undefined;
}

/** What the attack button does with the held directions on a street; right is the way he faces. */
function attackOf(buttons: Buttons, attacks: StreetAttacks): ActionClass {
  if (opposing(buttons)) {
    return Land;
  }

  if (buttons.has('down')) {
    return ForwardThrow;
  }

  const up = buttons.has('up');

  if (buttons.has('left')) {
    return (up ? undefined : attacks.back) ?? Idle;
  }

  if (buttons.has('right')) {
    return (up ? attacks.upForward : attacks.forward) ?? Idle;
  }

  return up ? attacks.up : Idle;
}

/** What the held directions alone do. A person never gets to the two falls: see `Controls.heldByPlayer`. */
function movementOf(buttons: Buttons): ActionClass {
  const sideways = buttons.has('left') || buttons.has('right');

  if (buttons.has('left') && buttons.has('right')) {
    return HeavyKnockdown;
  }

  if (buttons.has('up') && buttons.has('down')) {
    return buttons.has('left') ? SlidingKnockdown : Death;
  }

  if (buttons.has('down')) {
    return Crouch;
  }

  if (buttons.has('up')) {
    return sideways ? RunningJump : StandingJump;
  }

  return sideways ? Walk : Idle;
}
