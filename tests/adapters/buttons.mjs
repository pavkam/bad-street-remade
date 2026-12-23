// The game keeps the held buttons as a set of names. The tests write a set as one number, the sum of the
// buttons held: up 1, down 2, left 4, right 8, attack 16.

export const ControlButton = {
  Up: 1,
  Down: 2,
  Left: 4,
  Right: 8,
  Attack: 16,
  Horizontal: 12,
  Direction: 15,
  All: 31,
};

const BITS = new Map([
  ['up', ControlButton.Up],
  ['down', ControlButton.Down],
  ['left', ControlButton.Left],
  ['right', ControlButton.Right],
  ['attack', ControlButton.Attack],
]);

/** The buttons a number stands for. */
export function buttonsOf(mask) {
  return new Set([...BITS.keys()].filter((name) => (mask & BITS.get(name)) !== 0));
}

/** The number for a set of buttons. */
export function maskOf(buttons) {
  return [...buttons].reduce((mask, name) => mask | BITS.get(name), 0);
}

/** Hold the buttons of a number at each read, without the keys being typed. */
export function holdButtons(game, read) {
  game.keyboard.heldButtons = () => buttonsOf(typeof read === 'function' ? read() : read);
}

/** The keys that start a street from the title menu, one for each time the menu is ready. */
export function menuKeys(place) {
  if (place === 1) {
    return ['Enter'];
  }

  // Down to the stage and back up to the start.
  return ['ArrowDown', ...Array(place - 1).fill('ArrowRight'), 'ArrowUp', 'Enter'];
}
