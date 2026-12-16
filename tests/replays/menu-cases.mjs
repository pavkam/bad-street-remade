// The title menu and the attract demo, from the first render of the game: keys are pressed on a schedule
// (after the render with the given number, the named key is pressed and released `hold` renders later; see
// frame-keys.mjs) and the run ends after the render `end`. A game that starts is played with one life and
// its player killed at every stage frame, so that it ends and the menu comes back. The cases are played on
// the original (tools/reference/observations/menu.mjs) and on the game (tests/replays/menu.mjs).
// id; end: the last render; schedule: [{ render, key, hold }].
export const menuCases = [
  {
    id: 'settings',
    end: 400,
    schedule: [
      { render: 4, key: '1', hold: 2 },
      { render: 8, key: '2', hold: 2 },
      { render: 12, key: '3', hold: 2 },
      { render: 16, key: '1', hold: 2 },
      { render: 20, key: '4', hold: 2 },
    ],
  },
  {
    id: 'street-cycle',
    end: 60,
    schedule: Array.from({ length: 12 }, (_, index) => ({
      render: 4 + 4 * index,
      key: '1',
      hold: 2,
    })),
  },
  {
    id: 'unknown-keys',
    end: 60,
    schedule: [
      { render: 4, key: 'Z', hold: 2 },
      { render: 8, key: '5', hold: 2 },
      { render: 12, key: 'Space', hold: 2 },
      { render: 16, key: 'Escape', hold: 2 },
    ],
  },
  { id: 'idle', end: 520, schedule: [] },
  { id: 'demo-key', end: 560, schedule: [{ render: 200, key: 'A', hold: 2 }] },
  { id: 'demo-fire', end: 560, schedule: [{ render: 200, key: 'Enter', hold: 4 }] },
  { id: 'table-key', end: 560, schedule: [{ render: 400, key: 'A', hold: 2 }] },
  { id: 'table-fire', end: 560, schedule: [{ render: 400, key: 'Enter', hold: 4 }] },
  { id: 'start-in-demo', end: 560, schedule: [{ render: 200, key: '4', hold: 2 }] },
];
