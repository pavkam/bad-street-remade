// Test adapter: the street's room seen in sizes and places, through the game's own standings. A holder is
// { size, place } where the size is one of ordinary, tall, wide, bubble, both-places, prop, player and the
// place (0 or 1) is set for ordinary and tall holders only. The holders are real units in a real street, in
// the order the test gives them; the test names one by the object it gave (to `occupy`) or got (from
// `settle`), and the adapter answers with those objects.
import { game as createGame } from '../../dist/game/game.js';
import { standingOf } from '../../dist/units/unit-size.js';
import { newUnitState } from '../../dist/units/state.js';
import { UnitKind } from '../../dist/units/kinds.js';
import { emptyStreet } from './street-units.mjs';

/** A kind that can hold each size (the room reads the standing alone). */
const ROLES = {
  ordinary: UnitKind.Mafioso,
  tall: UnitKind.BasketBaller,
  wide: UnitKind.Gorilla,
  bubble: UnitKind.SpeechBubble,
  'both-places': UnitKind.Motorcyclist,
  prop: UnitKind.Bomb,
  player: UnitKind.Player,
};

/** The record of each holder the test named, by game. */
const records = new WeakMap();

/** The holder a unit's standing makes. */
function describe({ standing }) {
  return { size: standing.size, place: standing.place };
}

export function newRoom() {
  const game = createGame({ randomInteger: () => 0 });

  emptyStreet(game);
  records.set(game, new Map());

  return game;
}

function comeIn(game, holder) {
  const state = newUnitState(undefined);

  state.role = ROLES[holder.size];
  state.standing = standingOf(holder.size, holder.place);
  game.units.admit(state);
  records.get(game).set(holder, state);
}

/** Empties the street, then the holders come in, in the order given. */
export function occupy(game, holders) {
  emptyStreet(game);
  records.set(game, new Map());

  for (const holder of holders) {
    comeIn(game, holder);
  }
}

/** The holders now in the street, in the order they came in. */
export function holdersOf(game) {
  return game.units.present().map(({ state }) => describe(state));
}

function recordOf(game, holder) {
  const state = records.get(game).get(holder);

  if (state === undefined) {
    throw new RangeError('The holder was not given to occupy or got from settle');
  }

  return state;
}

/**
 * Asks for room: the speech bubble gives way, then the street answers. The answer is the holder the
 * request would be, undefined when it is denied, whether a denied spawn waits, and the holders in the
 * way (the objects the test named, in the order they came in). A holder given as `replacing` is not in
 * the way of its own new standing.
 */
export function askForRoom(game, request, replacing) {
  const state = replacing === undefined ? undefined : recordOf(game, replacing);
  const answer = game.playfield.spawner.askForRoom(request, state);
  const named = [...records.get(game)];

  return {
    placed:
      answer.standing === undefined
        ? undefined
        : { size: answer.standing.size, place: answer.standing.place },
    waits: answer.whenDenied === 'waits',
    blockers: named
      .filter(([, record]) => answer.blockers.includes(record))
      .map(([holder]) => holder),
  };
}

/**
 * Settles a placed request, the way the game does: a new holder comes in last, or the holder given as
 * `replacing` takes the standing (a swap). Gives the holder back, to name it by from then on.
 */
export function settle(game, placed, replacing) {
  if (replacing === undefined) {
    const holder = { size: placed.size, place: placed.place };

    comeIn(game, holder);

    return holder;
  }

  recordOf(game, replacing).standing = standingOf(placed.size, placed.place);

  return replacing;
}
