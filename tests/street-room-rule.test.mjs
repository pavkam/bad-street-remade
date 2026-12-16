import assert from 'node:assert/strict';
import test from 'node:test';
import { askForRoom, holdersOf, newRoom, occupy, settle } from './adapters/room-probe.mjs';

// The street has room for two. An actor has a size and stands in a place (0 or 1). This test states the
// rule of the room in those words and checks it against the game's allocation on every set of holders a
// play can reach (found by search from an empty street), for every request, so the rule can be restated
// in sizes and places without changing a decision.

const SPAWNS = ['ordinary', 'tall', 'bubble', 'motorcyclist', 'prop', 'player'];
/** What a holder can turn into by a swap (lift, leap, knock-back, transformation, 'previous'). */
const SWAPS = [
  { size: 'ordinary', prefer: 0 },
  { size: 'ordinary', prefer: 1 },
  { size: 'tall', prefer: 0 },
  { size: 'tall', prefer: 1 },
  { size: 'wide' },
];
const REQUESTS = [
  ...SPAWNS.map((size) => ({ size })),
  { size: 'ordinary', prefer: 1 },
  { size: 'tall', prefer: 1 },
];

const key = (holders) =>
  holders
    .map((holder) => (holder === undefined ? '-' : `${holder.size}${holder.place ?? ''}`))
    .join(' ');

/** The rule of the room, in sizes and places only. */
function rule(holders, request, replacing) {
  const after = holders.map((holder) => (holder === undefined ? undefined : { ...holder }));

  // A speech bubble gives way to whatever needs the top row (the first one found).
  if (['tall', 'wide', 'bubble', 'motorcyclist'].includes(request.size)) {
    const bubble = after.findIndex((holder) => holder?.size === 'bubble');

    if (bubble >= 0) {
      after[bubble] = undefined;
    }
  }

  const others = after.filter((_, slot) => slot !== replacing);
  const places = [undefined, undefined];

  for (const holder of others) {
    if (holder?.place !== undefined) {
      places[holder.place] = holder.size;
    }

    if (holder?.size === 'motorcyclist') {
      places[0] = 'motorcyclist';
      places[1] = 'motorcyclist';
    }
  }

  const count = (size) => others.filter((holder) => holder?.size === size).length;
  const free = [0, 1].filter((place) => places[place] === undefined);
  const first = request.prefer ?? 0;
  const place = free.includes(first) ? first : free[0];
  const slotsOf = (sizes) =>
    after
      .map((holder, slot) =>
        holder !== undefined && slot !== replacing && sizes.includes(holder.size) ? slot : -1,
      )
      .filter((slot) => slot >= 0);
  let placed;
  let blockers;

  switch (request.size) {
    case 'ordinary':
      placed = free.length > 0 ? { size: 'ordinary', place } : undefined;
      blockers = slotsOf(['ordinary', 'tall', 'motorcyclist']);
      break;
    case 'tall':
      placed = free.length > 0 && count('wide') === 0 ? { size: 'tall', place } : undefined;
      blockers = slotsOf(['ordinary', 'tall', 'motorcyclist', 'wide']);
      break;
    case 'bubble':
    case 'wide':
      placed =
        count('tall') + count('motorcyclist') + count('wide') === 0
          ? { size: request.size }
          : undefined;
      blockers = slotsOf(['tall', 'motorcyclist', 'wide']);
      break;
    case 'motorcyclist':
      placed = free.length === 2 && count('wide') === 0 ? { size: 'motorcyclist' } : undefined;
      blockers = slotsOf(['ordinary', 'tall', 'motorcyclist', 'wide', 'bubble']);
      break;
    default:
      placed = count(request.size) === 0 ? { size: request.size } : undefined;
      blockers = slotsOf([request.size]);
  }

  return { after, placed, blockers: placed === undefined ? blockers : [] };
}

/** Whether a denied spawn waits for room (a motorcyclist, a prop, a bubble) or is dropped (an ordinary or tall enemy). */
const DROPPED_WHEN_DENIED = ['ordinary', 'tall'];

function reachableHolders(game) {
  const start = Array.from({ length: 5 }, () => undefined);
  const seen = new Map([[key(start), start]]);
  const queue = [start];

  const visit = (holders) => {
    if (!seen.has(key(holders))) {
      seen.set(key(holders), holders);
      queue.push(holders);
    }
  };

  while (queue.length > 0) {
    const holders = queue.shift();

    for (let slot = 0; slot < 5; slot++) {
      if (holders[slot] === undefined) {
        for (const size of SPAWNS) {
          if (size === 'player' && holders.some((holder) => holder?.size === 'player')) {
            continue;
          }

          occupy(game, holders);
          const { placed } = askForRoom(game, { size });

          if (placed !== undefined) {
            settle(game, slot, { size }, placed);
            visit(holdersOf(game));
          }
        }

        continue;
      }

      visit(holders.map((holder, other) => (other === slot ? undefined : holder)));

      for (const request of SWAPS) {
        occupy(game, holders);
        const { placed } = askForRoom(game, request, slot);

        if (placed !== undefined) {
          settle(game, slot, request, placed);
          visit(holdersOf(game));
        }
      }
    }
  }

  return [...seen.values()];
}

test('the room answers as the rule of two places does, on every reachable set of holders', () => {
  const game = newRoom();
  const states = reachableHolders(game);
  let cases = 0;
  let placedRight = 0;
  const differences = [];

  for (const holders of states) {
    for (const request of REQUESTS) {
      occupy(game, holders);
      const answer = askForRoom(game, request);
      const expected = rule(holders, request);

      cases++;
      placedRight += expected.placed?.place === 1 ? 1 : 0;

      if (
        JSON.stringify(answer.placed) !== JSON.stringify(expected.placed) ||
        (answer.placed === undefined &&
          answer.waits !== !DROPPED_WHEN_DENIED.includes(request.size)) ||
        (answer.placed === undefined &&
          JSON.stringify(answer.blockers) !== JSON.stringify(expected.blockers)) ||
        key(holdersOf(game)) !== key(expected.after)
      ) {
        differences.push(`${key(holders)} + ${request.size}${request.prefer ?? ''}`);
      }
    }
  }

  assert.deepEqual(differences.slice(0, 5), []);
  assert.equal(states.length, 3686);
  assert.equal(cases, 3686 * REQUESTS.length);
  assert.ok(placedRight > 0);
});

test('a swap leaves its own artwork out of the way, with the same rule', () => {
  const game = newRoom();
  const differences = [];

  for (const holders of reachableHolders(game)) {
    for (let slot = 0; slot < 5; slot++) {
      if (holders[slot] === undefined) {
        continue;
      }

      for (const request of SWAPS) {
        occupy(game, holders);
        const answer = askForRoom(game, request, slot);
        const expected = rule(holders, request, slot);

        if (JSON.stringify(answer.placed) !== JSON.stringify(expected.placed)) {
          differences.push(
            `${key(holders)} slot ${slot} -> ${request.size}${request.prefer ?? ''}`,
          );
        }
      }
    }
  }

  assert.deepEqual(differences.slice(0, 5), []);
});

test('a request that names the other place lands there when it is free', () => {
  const game = newRoom();

  occupy(game, [{ size: 'player' }, undefined, undefined, undefined, undefined]);
  assert.deepEqual(askForRoom(game, { size: 'ordinary', prefer: 1 }).placed, {
    size: 'ordinary',
    place: 1,
  });
  assert.deepEqual(askForRoom(game, { size: 'ordinary' }).placed, { size: 'ordinary', place: 0 });
  occupy(game, [
    { size: 'player' },
    { size: 'ordinary', place: 1 },
    undefined,
    undefined,
    undefined,
  ]);
  assert.deepEqual(askForRoom(game, { size: 'tall' }).placed, { size: 'tall', place: 0 });
  occupy(game, [
    { size: 'player' },
    { size: 'ordinary', place: 0 },
    undefined,
    undefined,
    undefined,
  ]);
  assert.deepEqual(askForRoom(game, { size: 'tall' }).placed, { size: 'tall', place: 1 });
});
