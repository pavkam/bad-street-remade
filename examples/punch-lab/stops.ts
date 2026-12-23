import { SHIPPED_ROUTE, SHIPPED_STREETS } from 'badstr/streets/shipped-streets.js';
import type { Image } from 'badstr/rendering/index.js';
import type { PlayerAction } from 'badstr/units/player.js';
import { ok, requiredAt } from 'badstr/utils.js';
import { moves, type settings } from './settings.js';

type Move = keyof typeof moves;

/** The name of each street and the place it shows, in the order of `SHIPPED_STREETS`. */
const NAMES = [
  ['Street One', 'Pizza block'],
  ['Street Two', 'Park and zoo'],
  ['Street Three', 'Laundromat'],
  ['Street Four', 'Docks'],
  ['Street Five', 'Court'],
  ['Street Six', 'The Ritz'],
  ['Street Seven', 'Scrapyard'],
  ['Street Eight', 'Noodle bars'],
  ['Street Nine', 'Fair'],
  ['Street Ten', 'Boxing gym'],
  ['Bank Row', 'Financial street'],
  ['The Strip', 'Neon and dice'],
  ['Bingo Avenue', 'Bingo hall'],
  ['The Plaza', 'Last stop'],
] as const;

/** One stage of the game, as the lab offers it. */
export interface Stop {
  /** The number the game's menu shows. */
  readonly stage: number;
  readonly name: string;
  readonly place: string;
  readonly panorama: Image;
  /** Its attacks by the lab's names. */
  readonly attacks: Readonly<Record<keyof typeof settings.attacks, Move>>;
}

function nameOf(action: PlayerAction | undefined): Move {
  const known = (Object.keys(moves) as Move[]).find((name) => moves[name] === action);

  ok(known, 'The lab knows every move of the streets');

  return known;
}

export const stops: readonly Stop[] = SHIPPED_ROUTE.map((index, place) => {
  const { attacks, panorama } = requiredAt(SHIPPED_STREETS, index);
  const [name, shows] = requiredAt(NAMES, index);

  return {
    stage: place + 1,
    name,
    place: shows,
    panorama,
    attacks: {
      up: nameOf(attacks.up),
      forward: nameOf(attacks.forward),
      back: nameOf(attacks.back),
    },
  };
});

/** The stages that give the player this move. */
export function stagesWith(move: string): number[] {
  return stops
    .filter(({ attacks }) => Object.values(attacks).some((name) => name === move))
    .map(({ stage }) => stage);
}
