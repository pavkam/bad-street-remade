// Games played from the menu to their end with the player killed one stage frame after each start, so
// that what is recorded is the stage cards and the screens around them and not the street's own frames
// (the tapes cover those). Each case is played on the original (the dos-verification-v1 tag)
// and on the game (here): the same menu keys (a digit each), the same lives given at stage frame 1.
// id; menu: the keys of the menu, in order ('3' starts, '1' picks the next street, '2' the players);
// lives: the lives of each player; players: one or two.
export const stageCardCases = [
  { id: 'street-one', menu: '3', lives: 2, players: 1 },
  { id: 'street-three', menu: '113', lives: 2, players: 1 },
  { id: 'two-players', menu: '23', lives: 2, players: 2 },
  { id: 'last-life', menu: '3', lives: 1, players: 1 },
];
