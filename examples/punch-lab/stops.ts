import { LONG_STREETS } from 'badstr/streets/long-streets.js';
import { SHIPPED_ROUTE } from 'badstr/streets/shipped-streets.js';
import type { Image } from 'badstr/rendering/index.js';
import type { PlayerAction } from 'badstr/units/player.js';
import { requiredAt } from 'badstr/utils.js';
import { moves, type settings } from './settings.js';

type Move = keyof typeof moves;

/** The streets as the player meets them, by stage number, with the place each one shows. */
const NAMES = [
  ['Street One', 'Pizza block'],
  ['Street Two', 'Park and zoo'],
  ['Street Three', 'Laundromat'],
  ['Street Four', 'Docks'],
  ['Street Five', 'Court'],
  ['Bank Row', 'Financial street'],
  ['Street Six', 'The Ritz'],
  ['The Strip', 'Neon and dice'],
  ['Street Seven', 'Scrapyard'],
  ['Street Nine', 'Fair'],
  ['Street Eight', 'Noodle bars'],
  ['Bingo Avenue', 'Bingo hall'],
  ['Street Ten', 'Boxing gym'],
  ['The Plaza', 'Last stop'],
] as const;

/** One stage of the game, as the lab offers it. */
export interface Stop {
  /** The number the game's menu shows. */
  readonly stage: number;
  readonly name: string;
  readonly place: string;
  readonly panorama: Image;
  /** Its attacks by the lab's names. A direction the street leaves out has none. */
  readonly attacks: Readonly<Record<keyof typeof settings.attacks, Move | undefined>>;
}

function nameOf(action: PlayerAction | undefined): Move | undefined {
  return (Object.keys(moves) as Move[]).find((name) => moves[name] === action);
}

export const stops: readonly Stop[] = SHIPPED_ROUTE.map((index, place) => {
  const { attacks, panorama } = requiredAt(LONG_STREETS, index);
  const [name, shows] = requiredAt(NAMES, place);

  return {
    stage: place + 1,
    name,
    place: shows,
    panorama,
    attacks: {
      up: nameOf(attacks.up),
      forward: nameOf(attacks.forward),
      back: nameOf(attacks.back),
      upForward: nameOf(attacks.upForward),
    },
  };
});

/** The stages that give the player this move. */
export function stagesWith(move: string): number[] {
  return stops
    .filter(({ attacks }) => Object.values(attacks).some((name) => name === move))
    .map(({ stage }) => stage);
}
