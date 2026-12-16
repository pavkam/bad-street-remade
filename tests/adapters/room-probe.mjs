// Test adapter: the street's room seen in sizes and places, through the game's own standings. A holder is
// { size, place } where the size is one of ordinary, tall, wide, bubble, motorcyclist, prop, player and the
// place (0 or 1) is set for ordinary and tall holders only.
import { GameComponents } from '../../dist/game/components.js';
import { standingOf } from '../../dist/game/playfield/actor-size.js';
import { ActorKind } from '../../dist/game/actors/kinds.js';

const ROLES = {
  ordinary: ActorKind.Mafioso,
  tall: ActorKind.BasketBaller,
  wide: ActorKind.Gorilla,
  bubble: ActorKind.SpeechBubble,
  'both-places': ActorKind.Motorcyclist,
  prop: ActorKind.Bomb,
  player: ActorKind.Player,
};

/** The holder an entity's standing makes, or undefined for a free slot. */
export function describe({ standing }) {
  return standing === undefined ? undefined : { size: standing.size, place: standing.place };
}

export function newRoom() {
  const game = new GameComponents({ randomInteger: () => 0 });

  game.spawner.clearSlots();

  return game;
}

/** Puts the holders in the five slots (undefined for a free slot). */
export function occupy(game, holders) {
  for (const [slot, holder] of holders.entries()) {
    const entity = game.slots.items[slot];

    entity.standing = holder === undefined ? undefined : standingOf(holder.size, holder.place);
    entity.role = holder === undefined ? undefined : ROLES[holder.size];
  }
}

/** The holders now in the five slots. */
export function holdersOf(game) {
  return game.slots.items.map(describe);
}

/**
 * Asks for room: the speech bubble gives way, then the street answers. The answer is the holder the
 * request would be, undefined when it is denied, whether a denied spawn waits, and the slots in the
 * way. A slot given as `replacing` is not in the way of its own new standing.
 */
export function askForRoom(game, request, replacing) {
  const entity = replacing === undefined ? undefined : game.slots.items[replacing];
  const answer = game.spawner.askForRoom(request, entity);

  return {
    placed:
      answer.standing === undefined
        ? undefined
        : { size: answer.standing.size, place: answer.standing.place },
    waits: answer.whenDenied === 'waits',
    blockers: answer.blockers.map((holder) => holder.index).sort(),
  };
}

/** Settles a placed request into the slot (a spawn or a swap), the way the game does. */
export function settle(game, slot, request, placed) {
  const entity = game.slots.items[slot];

  entity.standing = standingOf(placed.size, placed.place);
  entity.role = ROLES[request.size];
}
