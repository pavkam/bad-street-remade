import assert from 'node:assert/strict';
import test from 'node:test';
import { GameParameters } from '../dist/parameters.js';
import { askForRoom, holdersOf, newRoom, occupy, settle } from './adapters/room-probe.mjs';

// The street has room for two. An actor has a size and stands in a place (0 or 1). This test states the
// rule of the room in those words and checks it against the game's allocation on every set of holders a
// play can reach (found by search from an empty street), for every request, so the rule can be restated
// in sizes and places without changing a decision. The holders are a list in the order they came in:
// the player at most once, and as many others as a street holds.

const SPAWNS = ['ordinary', 'tall', 'bubble', 'both-places', 'prop', 'player'];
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
/** The sizes that need the top row: a speech bubble gives way to a request for one. */
const NEEDS_TOP_ROW = ['tall', 'wide', 'bubble', 'both-places'];

const key = (holders) => holders.map((holder) => `${holder.size}${holder.place ?? ''}`).join(' ');

/** Whether one more of `size` may come in: the player once, another while the street is not full. */
function hasPlaceFor(holders, size) {
  const others = holders.filter((holder) => holder.size !== 'player').length;

  return size === 'player' ? others === holders.length : others < GameParameters.street.mostOthers;
}

/**
 * The rule of the room, in sizes and places only: who is left once a bubble has given way, where the
 * request stands, and who is in its way when it has no room. A holder given as `replacing` asks for
 * itself and is not in its own way.
 */
function rule(holders, request, replacing) {
  // A speech bubble gives way to whatever needs the top row: the first one found, the newest first.
  const givesWay = NEEDS_TOP_ROW.includes(request.size)
    ? holders.findLast((holder) => holder.size === 'bubble')
    : undefined;
  const after = holders.filter((holder) => holder !== givesWay);
  const others = after.filter((holder) => holder !== replacing);
  const places = [undefined, undefined];

  for (const holder of others) {
    if (holder.place !== undefined) {
      places[holder.place] = holder.size;
    }

    if (holder.size === 'both-places') {
      places[0] = 'both-places';
      places[1] = 'both-places';
    }
  }

  const count = (size) => others.filter((holder) => holder.size === size).length;
  const free = [0, 1].filter((place) => places[place] === undefined);
  const first = request.prefer ?? 0;
  const place = free.includes(first) ? first : free[0];
  const holding = (sizes) => others.filter((holder) => sizes.includes(holder.size));
  let placed;
  let blockers;

  switch (request.size) {
    case 'ordinary':
      placed = free.length > 0 ? { size: 'ordinary', place } : undefined;
      blockers = holding(['ordinary', 'tall', 'both-places']);
      break;
    case 'tall':
      placed = free.length > 0 && count('wide') === 0 ? { size: 'tall', place } : undefined;
      blockers = holding(['ordinary', 'tall', 'both-places', 'wide']);
      break;
    case 'bubble':
    case 'wide':
      placed =
        count('tall') + count('both-places') + count('wide') === 0
          ? { size: request.size }
          : undefined;
      blockers = holding(['tall', 'both-places', 'wide']);
      break;
    case 'both-places':
      placed = free.length === 2 && count('wide') === 0 ? { size: 'both-places' } : undefined;
      blockers = holding(['ordinary', 'tall', 'both-places', 'wide', 'bubble']);
      break;
    default:
      placed = count(request.size) === 0 ? { size: request.size } : undefined;
      blockers = holding([request.size]);
  }

  return { after, placed, blockers: placed === undefined ? blockers : [] };
}

/**
 * The sets of holders a play can reach: lists in the order they came in, of the player and at most four
 * others. (Counted over five numbered places with gaps between them, the same search found 3686.)
 */
const REACHABLE_SETS = 710;

/** Whether the game named the same holders as the rule, in the same order. */
const sameHolders = (named, expected) =>
  named.length === expected.length && named.every((holder, at) => holder === expected[at]);

/** Whether a denied spawn waits for room (a motorcyclist, a prop, a bubble) or is dropped (an ordinary or tall enemy). */
const DROPPED_WHEN_DENIED = ['ordinary', 'tall'];

/** A speech bubble takes no other size: it would give way to its own request. */
const swaps = (holder) => holder.size !== 'bubble';

function reachableHolders(game) {
  const start = [];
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

    // One more comes in.
    for (const size of SPAWNS.filter((spawned) => hasPlaceFor(holders, spawned))) {
      occupy(game, holders);
      const { placed } = askForRoom(game, { size });

      if (placed !== undefined) {
        settle(game, placed);
        visit(holdersOf(game));
      }
    }

    for (const holder of holders) {
      // It leaves.
      visit(holders.filter((other) => other !== holder));

      // It takes another size.
      for (const request of swaps(holder) ? SWAPS : []) {
        occupy(game, holders);
        const { placed } = askForRoom(game, request, holder);

        if (placed !== undefined) {
          settle(game, placed, holder);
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
        (answer.placed === undefined && !sameHolders(answer.blockers, expected.blockers)) ||
        key(holdersOf(game)) !== key(expected.after)
      ) {
        differences.push(`${key(holders)} + ${request.size}${request.prefer ?? ''}`);
      }
    }
  }

  assert.deepEqual(differences.slice(0, 5), []);
  assert.equal(states.length, REACHABLE_SETS);
  assert.equal(cases, REACHABLE_SETS * REQUESTS.length);
  assert.ok(placedRight > 0);
  assert.ok(
    states.every((holders) => holders.length <= GameParameters.street.mostOthers + 1),
    'the player and as many others as a street holds',
  );
});

test('a swap leaves its own artwork out of the way, with the same rule', () => {
  const game = newRoom();
  const differences = [];

  for (const holders of reachableHolders(game)) {
    for (const [at, holder] of holders.filter(swaps).entries()) {
      for (const request of SWAPS) {
        occupy(game, holders);
        const answer = askForRoom(game, request, holder);
        const expected = rule(holders, request, holder);

        if (JSON.stringify(answer.placed) !== JSON.stringify(expected.placed)) {
          differences.push(
            `${key(holders)}: ${key([holder])} (${at + 1} of those that swap) -> ${request.size}${request.prefer ?? ''}`,
          );
        }
      }
    }
  }

  assert.deepEqual(differences.slice(0, 5), []);
});

test('a request that names the other place lands there when it is free', () => {
  const game = newRoom();

  occupy(game, [{ size: 'player' }]);
  assert.deepEqual(askForRoom(game, { size: 'ordinary', prefer: 1 }).placed, {
    size: 'ordinary',
    place: 1,
  });
  assert.deepEqual(askForRoom(game, { size: 'ordinary' }).placed, { size: 'ordinary', place: 0 });
  occupy(game, [{ size: 'player' }, { size: 'ordinary', place: 1 }]);
  assert.deepEqual(askForRoom(game, { size: 'tall' }).placed, { size: 'tall', place: 0 });
  occupy(game, [{ size: 'player' }, { size: 'ordinary', place: 0 }]);
  assert.deepEqual(askForRoom(game, { size: 'tall' }).placed, { size: 'tall', place: 1 });
});
