// Serves asset-allocation.json: every decision of the street's room for unit pictures (sizes and the
// places they stand in), in the game's terms, swept over every mix of residents.
import { createHash } from 'node:crypto';
import { game as createGame } from '../../../dist/game/game.js';
import { UnitKind } from '../../../dist/units/kinds.js';
import { SIZE_MEASURES, standingOf } from '../../../dist/units/unit-size.js';

const SLOTS = 5;

/** Every standing the game has: each size, in each of its places. Tests may register sizes of their own; they are left out. */
const STANDINGS = Object.entries(SIZE_MEASURES)
  .filter(([size]) => !size.startsWith('recorded-'))
  .flatMap(([size, { places }]) =>
    places === 1 ? [standingOf(size, 0), standingOf(size, 1)] : [standingOf(size)],
  );
const RESIDENTS = [...STANDINGS, undefined];
const REQUESTS = STANDINGS.map(({ size, place }) =>
  place === undefined ? { size } : { size, prefer: place },
);

const nameOf = (standing) =>
  standing === undefined
    ? 'free'
    : standing.place === undefined
      ? standing.size
      : `${standing.size}@${standing.place}`;
const requestName = ({ size, prefer }) => (prefer === undefined ? size : `${size}@${prefer}`);

function newGame() {
  const game = createGame({ randomInteger: () => 0 });

  game.playfield.spawner.clearSlots();

  return game;
}

/** A resident of each slot: its standing, and a role that can hold it (the bubble's is the speech bubble). */
function occupy(game, residents, role = UnitKind.Mafioso) {
  for (const [slot, standing] of residents.entries()) {
    const actor = game.slots.items[slot];

    actor.standing = standing;
    actor.role =
      standing === undefined
        ? undefined
        : standing.size === 'bubble'
          ? UnitKind.SpeechBubble
          : role;
  }
}

/** The street's answer to a request: the standing granted or "denied", what a denied request does, and the slots in the way. */
function ask(game, request, replacing) {
  const { standing, blockers, whenDenied } = game.playfield.spawner.askForRoom(request, replacing);

  return standing === undefined
    ? `denied:${whenDenied}:${[...(blockers ?? [])].map((slot) => slot.index ?? slot).join(',')}`
    : `granted:${nameOf(standing)}`;
}

function digest(parts) {
  const hash = createHash('sha256');

  for (const part of parts) {
    hash.update(`${part}\n`);
  }

  return hash.digest('hex');
}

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

function unitSnapshot(game, slot) {
  const { role, standing, previousStanding, x, y, health, partner } = game.slots.items[slot];

  return [role, nameOf(standing), nameOf(previousStanding), x, y, health, partner?.index].join(',');
}

const residentsOf = (game) =>
  game.slots.items.map((actor) => `${actor.role ?? 'free'}:${nameOf(actor.standing)}`).join(' ');

export function captureAssetAllocation() {
  const game = newGame();

  // 1. One request against one resident.
  const singleOccupant = {};

  for (const resident of RESIDENTS) {
    occupy(game, [resident, undefined, undefined, undefined, undefined]);
    singleOccupant[nameOf(resident)] = Object.fromEntries(
      REQUESTS.map((request) => [requestName(request), ask(game, request)]),
    );
  }

  // 2. Every mix of residents in the five slots, for every request.
  const selection = [];

  for (const residents of configurations(SLOTS, RESIDENTS)) {
    occupy(game, residents);

    for (const request of REQUESTS) {
      selection.push(ask(game, request));
    }
  }

  // 3. A speech bubble gives way before the room is decided.
  const bubbleStates = [
    [undefined, UnitKind.Mafioso],
    [standingOf('bubble'), UnitKind.SpeechBubble],
    [standingOf('wide'), UnitKind.Mafioso],
    [standingOf('ordinary', 0), UnitKind.Mafioso],
    [standingOf('prop'), UnitKind.Bomb],
    [standingOf('tall', 0), UnitKind.BasketBaller],
  ];
  const eviction = [];

  for (const states of configurations(SLOTS, bubbleStates)) {
    for (const request of REQUESTS) {
      game.playfield.spawner.clearSlots();

      for (const [slot, [standing, role]] of states.entries()) {
        game.slots.items[slot].standing = standing;
        game.slots.items[slot].role = standing === undefined ? undefined : role;
      }

      eviction.push([ask(game, request), residentsOf(game)].join('|'));
    }
  }

  // 4. Spawning each spawn beside every pair of residents.
  const spawn = [];
  const spawns = Object.keys(game.cast.spawns).filter((name) => name !== 'player');

  for (const [first, second] of configurations(2, RESIDENTS)) {
    // The player is never spawned into a slot beyond the first, so the sweep leaves it out.
    for (const name of spawns) {
      const fresh = newGame();

      occupy(fresh, [first, second, undefined, undefined, undefined]);
      const result = fresh.playfield.spawner.spawn(fresh.slots.at(2), fresh.cast.spawns[name]);

      spawn.push([name, result, unitSnapshot(fresh, 2)].join('|'));
    }
  }

  // 5. Capacity: the lowest free slot with room.
  const capacity = [];
  const states = [
    [undefined, undefined],
    ...STANDINGS.map((standing) => [UnitKind.Mafioso, standing]),
    [UnitKind.Mafioso, undefined],
  ];

  for (const residents of configurations(SLOTS, states)) {
    for (const [slot, [role, standing]] of residents.entries()) {
      game.slots.items[slot].role = role;
      game.slots.items[slot].standing = standing;
    }

    capacity.push(String(game.slots.lowestFreeWithRoom()?.index));
  }

  // 6. The bomb and the extra-life heart cannot both be in the street, and neither can two bombs.
  const props = {};

  for (const [first, second] of [
    ['bomb', 'flying-heart'],
    ['flying-heart', 'bomb'],
    ['bomb', 'bomb'],
  ]) {
    const fresh = newGame();
    const a = fresh.playfield.spawner.spawn(fresh.slots.at(1), fresh.cast.spawns[first]);
    const b = fresh.playfield.spawner.spawn(fresh.slots.at(2), fresh.cast.spawns[second]);

    fresh.playfield.spawner.leaveRoom(fresh.slots.at(1));
    fresh.slots.items[1].standing = undefined;
    fresh.slots.items[1].role = undefined;
    const c = fresh.playfield.spawner.spawn(fresh.slots.at(3), fresh.cast.spawns[second]);

    props[`${first} then ${second}`] = [a, b, c];
  }

  // 7. A live unit changing size beside another.
  const replace = [];

  for (const own of STANDINGS) {
    for (const other of RESIDENTS) {
      for (const request of REQUESTS) {
        const fresh = newGame();

        occupy(fresh, [undefined, own, other, undefined, undefined]);
        let changed;

        try {
          changed = fresh.playfield.spawner.changeSize(fresh.slots.at(1), request);
        } catch (error) {
          changed = String(error);
        }

        replace.push([changed, unitSnapshot(fresh, 1)].join('|'));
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
