// Who is in the street, for tests. The game holds its units as one list in the order they came in
// (`game.units`: `player`, `present()`, `inPlay()`, `enemies()`, `unitOf(state)`); a test names a unit by
// what it brought in, never by a place.
import assert from 'node:assert/strict';

/** Empties the street, as the start of a stage does. */
export function emptyStreet(game) {
  game.playfield.clear();
}

/**
 * Brings a unit of the named spawn into the street and gives it back: the unit, whose record is
 * `unit.state`. The street must have room for it. `at` puts it somewhere else than its entry, seen there.
 */
export function bringIn(game, name, { behavior, at } = {}) {
  const spawn = game.cast.spawns[name];

  assert.ok(spawn, `no spawn is named ${name}`);
  assert.equal(game.playfield.spawner.spawn(spawn, behavior), 'spawned', `${name} comes in`);
  const unit = game.units.present().at(-1);

  if (at !== undefined) {
    moveTo(unit, at);
  }

  return unit;
}

/** Puts a unit at `x`, where it is seen from then on, as a unit that appears there is. */
export function moveTo(unit, x) {
  const { y, facing } = unit.state;

  unit.appearAt({ x, y, facing });
}

/** The records of everyone in the street, in the order they came in. */
export function statesOf(game) {
  return game.units.present().map(({ state }) => state);
}

/** The records of those in the street who are not the player, in the order they came in. */
export function othersOf(game) {
  return statesOf(game).filter((state) => state !== game.units.player);
}

/** The unit of the first record of `kind` in the street; an error naming the kind when there is none. */
export function firstOf(game, kind) {
  const unit = game.units.present().find(({ state }) => state.role === kind);

  assert.ok(unit, `no ${kind} is in the street`);

  return unit;
}

const numbers = new WeakMap();

/**
 * How a record names another unit: the player as 'player', anyone else as 'unit n' by the order in
 * which this naming first met them in the street, so a name stays when others leave.
 */
export function namesOf(units) {
  let known = numbers.get(units);

  if (!known) {
    known = new Map();
    numbers.set(units, known);
  }

  return (state) => {
    for (const { state: present } of units.present()) {
      if (present !== units.player && !known.has(present)) {
        known.set(present, known.size + 1);
      }
    }

    if (state === units.player) {
      return 'player';
    }

    return known.has(state) ? `unit ${known.get(state)}` : 'a unit never seen in the street';
  };
}
