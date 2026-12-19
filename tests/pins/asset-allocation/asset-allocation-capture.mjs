import { recordedName } from '../../adapters/recorded/names.mjs';
// Serves asset-allocation.json: every decision of the street's room for unit pictures (sizes and the
// places they stand in), in the game's terms, swept over every mix of units a street holds.
import { placeUnit } from '../../../dist/playfield/placement.js';
import { createHash } from 'node:crypto';
import { game as createGame } from '../../../dist/game/game.js';
import { GameParameters } from '../../../dist/parameters.js';
import { UnitKind } from '../../adapters/recorded/kinds.mjs';
import { SIZE_MEASURES, standingOf } from '../../../dist/units/unit-size.js';
import { emptyStreet, namesOf, standIn } from '../../adapters/street-units.mjs';

/** A street holds the player and this many others. */
const MOST_OTHERS = GameParameters.street.mostOthers;

/** Every standing the game has: each size, in each of its places. Tests may register sizes of their own; they are left out. */
const STANDINGS = Object.entries(SIZE_MEASURES)
  .filter(([size]) => !size.startsWith('recorded-'))
  .flatMap(([size, { places }]) =>
    places === 1 ? [standingOf(size, 0), standingOf(size, 1)] : [standingOf(size)],
  );
const PLAYER_STANDING = standingOf('player');
/** What one of the others can hold. */
const OTHER_STANDINGS = STANDINGS.filter(({ size }) => size !== 'player');
const RESIDENTS = [...STANDINGS, undefined];
const REQUESTS = STANDINGS.map(({ size, place }) =>
  place === undefined ? { size } : { size, prefer: place },
);

const nameOf = (standing) =>
  standing === undefined
    ? 'none'
    : standing.place === undefined
      ? standing.size
      : `${standing.size}@${standing.place}`;
const requestName = ({ size, prefer }) => (prefer === undefined ? size : `${size}@${prefer}`);

function newGame() {
  const game = createGame({ randomInteger: () => 0 });

  emptyStreet(game);

  return game;
}

/**
 * Empties the street, then one unit for each standing comes in, in that order, of a kind that has the
 * size (the player's is the player). Gives the units.
 */
function occupy(game, standings) {
  emptyStreet(game);

  return standings.map((standing) => standIn(game, standing));
}

/** The street's answer to a request: the standing granted or "denied", what a denied request does, and what those in the way hold. */
function ask(game, request, replacing) {
  const { standing, blockers, whenDenied } = placeUnit(game.playfield.units, request, replacing);

  return standing === undefined
    ? `denied:${whenDenied}:${blockers.map((blocker) => nameOf(blocker.standing)).join(',')}`
    : `granted:${nameOf(standing)}`;
}

function digest(parts) {
  const hash = createHash('sha256');

  for (const part of parts) {
    hash.update(`${part}\n`);
  }

  return hash.digest('hex');
}

/** Every list of `length` of the values, in every order; the one empty list for no length. */
function* configurations(length, values) {
  const counters = Array.from({ length }, () => 0);

  for (;;) {
    yield counters.map((index) => values[index]);
    let place = length - 1;

    while (place >= 0 && ++counters[place] === values.length) {
      counters[place--] = 0;
    }

    if (place < 0) {
      return;
    }
  }
}

/**
 * Every street the sweeps fill: up to as many others as a street holds, of the given values, in every
 * order of arrival, with the player there before them and without him.
 */
function* streets(values) {
  for (let others = 0; others <= MOST_OTHERS; others++) {
    for (const list of configurations(others, values)) {
      yield list;
      yield [PLAYER_STANDING, ...list];
    }
  }
}

/** One unit as the room left it; another unit by the name the street's naming gives it. */
function unitSnapshot(game, { role, standing, previousStanding, x, y, health, partner }) {
  const name = namesOf(game.playfield.units);

  return [
    recordedName(role),
    nameOf(standing),
    nameOf(previousStanding),
    x,
    y,
    health,
    partner === undefined ? undefined : name(partner),
  ].join(',');
}

const residentsOf = (game) =>
  game.playfield.units
    .present()
    .map(({ state }) => `${recordedName(state.role)}:${nameOf(state.standing)}`)
    .join(' ');

export function captureAssetAllocation() {
  const game = newGame();

  // 1. One request against one resident.
  const singleOccupant = {};

  for (const resident of RESIDENTS) {
    singleOccupant[resident === undefined ? 'nobody' : nameOf(resident)] = Object.fromEntries(
      REQUESTS.map((request) => {
        occupy(game, resident === undefined ? [] : [resident]);

        return [requestName(request), ask(game, request)];
      }),
    );
  }

  // 2. Every street, for every request.
  const selection = [];

  for (const standings of streets(OTHER_STANDINGS)) {
    for (const request of REQUESTS) {
      occupy(game, standings);
      selection.push(ask(game, request));
    }
  }

  // 3. A speech bubble gives way before the room is decided: who is left in the street after the answer.
  const bubbleMix = [
    standingOf('bubble'),
    standingOf('wide'),
    standingOf('ordinary', 0),
    standingOf('prop'),
    standingOf('tall', 0),
  ];
  const eviction = [];

  for (const standings of streets(bubbleMix)) {
    for (const request of REQUESTS) {
      occupy(game, standings);
      eviction.push([ask(game, request), residentsOf(game)].join('|'));
    }
  }

  // 4. Each spawn coming in beside every pair of residents: the answer, and the newcomer when there is one.
  const spawn = [];
  // The player comes in before anyone else, so the sweep leaves him out.
  const spawns = Object.keys(game.cast.spawns).filter((name) => name !== 'player');

  for (const pair of configurations(2, RESIDENTS)) {
    for (const name of spawns) {
      const fresh = newGame();
      const residents = occupy(
        fresh,
        pair.filter((standing) => standing !== undefined),
      );
      const result = fresh.playfield.spawn(fresh.cast.spawns[name]);
      const newcomer = fresh.playfield.units.present().at(-1);

      spawn.push(
        [
          recordedName(name),
          result,
          result === 'spawned' && !residents.includes(newcomer)
            ? unitSnapshot(fresh, newcomer.state)
            : 'nobody',
        ].join('|'),
      );
    }
  }

  // 5. Who may still come in: how many use the room, and whether the street has a place for another and
  // for the player. A unit of the street's script waits while the room is all in use or the street is full.
  const capacity = [];

  for (const holdings of streets([...OTHER_STANDINGS, 'none'])) {
    emptyStreet(game);

    for (const holding of holdings) {
      if (holding === 'none') {
        // In the street, holding nothing of its room.
        standIn(game, undefined, UnitKind.Thug);
      } else {
        standIn(game, holding);
      }
    }

    capacity.push(
      [
        game.playfield.units.countPlaced(),
        game.playfield.units.hasPlaceFor(UnitKind.Thug),
        game.playfield.units.hasPlaceFor(UnitKind.Player),
      ].join(','),
    );
  }

  // 6. The bomb and the extra-life heart cannot both be in the street, and neither can two bombs.
  const props = {};

  for (const [first, second] of [
    ['bomb', 'flying-heart'],
    ['flying-heart', 'bomb'],
    ['bomb', 'bomb'],
  ]) {
    const fresh = newGame();
    const { playfield } = fresh;
    const a = playfield.spawn(fresh.cast.spawns[first]);
    const [{ state: earlier }] = fresh.playfield.units.present();
    const b = playfield.spawn(fresh.cast.spawns[second]);

    fresh.playfield.units.leave(earlier);
    const c = playfield.spawn(fresh.cast.spawns[second]);

    props[`${first} then ${second}`] = [a, b, c];
  }

  // 7. A unit in the street changing size beside another.
  const replace = [];

  for (const own of STANDINGS) {
    for (const other of RESIDENTS) {
      for (const request of REQUESTS) {
        const fresh = newGame();
        const [unit] = occupy(fresh, other === undefined ? [own] : [own, other]);
        let changed;

        try {
          changed = fresh.playfield.changeSize(unit.state, request);
        } catch (error) {
          changed = String(error);
        }

        replace.push([changed, unitSnapshot(fresh, unit.state)].join('|'));
      }
    }
  }

  return {
    singleOccupant,
    props,
    counts: {
      selection: selection.length,
      eviction: eviction.length,
      spawn: spawn.length,
      capacity: capacity.length,
      replace: replace.length,
    },
    hashes: {
      selection: digest(selection),
      eviction: digest(eviction),
      spawn: digest(spawn),
      capacity: digest(capacity),
      replace: digest(replace),
    },
  };
}
