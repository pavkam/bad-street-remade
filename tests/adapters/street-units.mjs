import { streetScenery } from '../../dist/playfield/drawing.js';
// Who is in the street, for tests. The game holds its units as one list in the order they came in
// (`game.playfield.units`: `player`, `present()`, `inPlay()`, `enemies()`, `unitOf(state)`); a test names a unit by
// what it brought in, never by a place.
import assert from 'node:assert/strict';
import { UnitKind } from '../../dist/units/kinds.js';
import { newUnitState } from '../../dist/units/state.js';

/** A kind that has each size, for a unit that only has to hold a standing. */
const KIND_OF_SIZE = {
  ordinary: UnitKind.Mafioso,
  tall: UnitKind.BasketBaller,
  wide: UnitKind.Gorilla,
  bubble: UnitKind.SpeechBubble,
  'both-places': UnitKind.Motorcyclist,
  prop: UnitKind.Bomb,
  player: UnitKind.Player,
};

/** Display an empty street at rest so drawing tests can position the camera directly. */
export function showPanorama({ playfield, assets }, panorama) {
  const scenery = streetScenery({
    camera: playfield.camera,
    units: playfield.units,
    pictures: assets.sprites,
    replacements: assets.panoramas,
  });

  scenery.enter(panorama, 0);
  playfield.draw = scenery.draw;
  playfield.camera.atRest();
}

/** Empties the street, as the start of a stage does. */
export function emptyStreet(game) {
  game.playfield.units.clear();
}

/**
 * Brings a unit of the named spawn into the street and gives it back: the unit, whose record is
 * `unit.state`. The street must have room for it. `at` puts it somewhere else than its entry, seen there.
 */
export function bringIn(game, name, { behavior, at } = {}) {
  const spawn = game.cast.spawns[name];

  assert.ok(spawn, `no spawn is named ${name}`);
  assert.equal(game.playfield.spawn(spawn, behavior), 'spawned', `${name} comes in`);
  const unit = game.playfield.units.present().at(-1);

  if (at !== undefined) {
    moveTo(unit, at);
  }

  return unit;
}

/**
 * A unit comes in holding `standing`, with a record of its own, without asking the street for room and
 * without an action: for a rule that reads the records alone (the room, the counts, the timers, the
 * reach), on mixes of units that no play brings in. Its kind is `kind`, or one that has the size; a unit
 * that holds no standing needs its kind named.
 */
export function standIn(game, standing, kind = KIND_OF_SIZE[standing?.size]) {
  assert.ok(kind, 'a unit that holds no standing needs its kind named');
  const state = newUnitState(undefined);

  state.role = kind;
  state.standing = standing;

  return game.playfield.units.admit(state);
}

/** Puts a unit at `x`, where it is seen from then on, as a unit that appears there is. */
export function moveTo(unit, x) {
  const { y, facing } = unit.state;

  unit.appearAt({ x, y, facing });
}

/** The records of everyone in the street, in the order they came in. */
export function statesOf(game) {
  return game.playfield.units.present().map(({ state }) => state);
}

/** The records of those in the street who are not the player, in the order they came in. */
export function othersOf(game) {
  return statesOf(game).filter((state) => state !== game.playfield.units.player);
}

/** The unit of the first record of `kind` in the street; an error naming the kind when there is none. */
export function firstOf(game, kind) {
  const unit = game.playfield.units.present().find(({ state }) => state.role === kind);

  assert.ok(unit, `no ${kind} is in the street`);

  return unit;
}

const numbers = new WeakMap();

/**
 * How a record names another unit: the player as 'player', anyone else as 'unit n' by the order in
 * which this naming first met them in the street, so a name stays when others leave.
 */
export function namesOf(units, scope = units) {
  let known = numbers.get(scope);

  if (!known) {
    known = new Map();
    numbers.set(scope, known);
  }

  const name = (state) => {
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

  // The recorded row includes its entrance even though only the playfield owns it now.
  name.originOf = (state) => units.origins.get(state);

  return name;
}
