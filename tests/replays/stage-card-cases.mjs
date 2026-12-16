// Games played from the menu to their end with the player killed one stage frame after each start, so
// that what is recorded is the stage cards and the screens around them and not the street's own frames
// (the tapes cover those). Each case is played on the original (tools/reference/observations/stage-card.mjs)
// and on the game (here): the same menu keys (a digit each), the same lives given at stage frame 1.
// id; menu: the keys of the menu, in order ('4' starts, '1' picks the next street, '2' the players);
// lives: the lives of each player; players: one or two.
export const stageCardCases = [
  { id: 'street-one', menu: '4', lives: 2, players: 1 },
  { id: 'street-three', menu: '114', lives: 2, players: 1 },
  { id: 'two-players', menu: '24', lives: 2, players: 2 },
  { id: 'last-life', menu: '4', lives: 1, players: 1 },
];
