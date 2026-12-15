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
