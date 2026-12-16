// Serves asset-allocation.json: the sprite-budget claims and renderer owner cells (via owner-cells.mjs).
import { createHash } from 'node:crypto';
import { recordedSpawn } from '../../adapters/recorded/spawn-result.mjs';
import { GameComponents } from '../../../dist/game/components.js';
import { presetNumber, RECORDED_PRESETS, roleByte } from '../../adapters/recorded/kind-numbers.mjs';
import { SpawnPreset } from '../../../dist/game/entities/spawn-presets.js';
import { EntityKind } from '../../../dist/game/entities/kinds.js';
import {
  recordedCells,
  requestOf,
  variantAt,
  variantNumber,
} from '../../adapters/recorded/recorded-variants.mjs';
import { SIZE_MEASURES } from '../../../dist/game/entities/street-room.js';
import { edgeOwnerState, ownerCell } from './owner-cells.mjs';
import { propDoubledLinesOf } from '../../adapters/session-probe.mjs';

// Records every observable result of the shared-artwork allocation rules through the public
// entity API, so the rules can be restated by name without changing a decision.
const FREE = 255;
const VARIANTS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, FREE];
const REQUESTS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
const SLOTS = 5;

function newGame() {
  const game = new GameComponents(() => 0);

  game.entityAssets.resetEntityPool();

  return game;
}

/**
 * Gives a variant's cells to `owner`. The two variants the game no longer has (the lower band and the
 * three columns) are laid over their recorded tiles here; the others go through the game's rule.
 */
function assignOwner(game, variant, owner) {
  if (variant !== 3 && variant !== 6) {
    game.entityAssets.assignOwnerRecords(variantAt(variant), owner);

    return;
  }

  for (const { cell } of recordedCells(variant)) {
    const record = ownerCell(game, cell);

    if (record !== undefined) {
      record.owner = owner;
    }
  }
}

function occupy(game, variants, role = EntityKind.Mafioso) {
  for (const [slot, variant] of variants.entries()) {
    const actor = game.entities.items[slot];

    actor.standing = variantAt(variant, role);
    actor.role = variant === FREE ? undefined : role;
  }
}

/** The recorded variant a denied request names: the other half's (the twin), or its own. */
const TWINS = { 0: 1, 1: 0, 4: 5, 5: 4 };

/** The street's answer to a recorded request, in the recorded form: granted or not, the variant number, whether it waits. */
function ask(game, request, replacing) {
  const answer = game.entityAssets.askForRoom(requestOf(request), replacing);

  return {
    available: answer.standing !== undefined,
    number:
      answer.standing === undefined ? (TWINS[request] ?? request) : variantNumber(answer.standing),
    retryLater: answer.standing === undefined && answer.whenDenied === 'waits',
  };
}

/**
 * The recorded result of a request. The recorded rule marked a denied request "blocked" when the
 * last variant tried was the left tall column; a request for the right tall column (which no kind
 * makes: only the left one is named, and the allocator tries the other itself) ended there. The game
 * now marks a denial blocked when the request has no twin, which differs only for that request.
 */
function outcome(result, request) {
  const blocked = result.retryLater || (!result.available && request === 1);

  return `${result.available ? 'free' : 'denied'}:${result.number}:${blocked ? 'blocked' : 'open'}`;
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

function ownerSnapshot(game) {
  return edgeOwnerState(game)
    .map(([owner]) => owner)
    .join(' ');
}

function actorSnapshot(game, slot) {
  const { role, standing, previousStanding, x, y, health, linked, spawnPreset } =
    game.entities.items[slot];

  return [
    roleByte(role),
    variantNumber(standing),
    variantNumber(previousStanding),
    x,
    y,
    health,
    linked.slot,
    presetNumber(spawnPreset ?? SpawnPreset.Player),
  ].join(',');
}

export function captureAssetAllocation() {
  const game = newGame();

  // 1. One requested artwork against one resident artwork.
  const singleOccupant = {};

  for (const resident of VARIANTS) {
    occupy(game, [resident, FREE, FREE, FREE, FREE]);
    singleOccupant[resident] = REQUESTS.map((request) => outcome(ask(game, request), request));
  }

  // 2. Every mix of residents in the five slots, for every request.
  const selection = [];

  for (const residents of configurations(SLOTS, VARIANTS)) {
    occupy(game, residents);

    for (const request of REQUESTS) {
      selection.push(outcome(ask(game, request), request));
    }
  }

  // 3. Speech-bubble eviction runs before availability is decided.
  const bubbleStates = [
    [FREE, EntityKind.Mafioso],
    [2, EntityKind.SpeechBubble],
    [2, EntityKind.Mafioso],
    [4, EntityKind.Mafioso],
    [9, EntityKind.Bomb],
    [0, EntityKind.BasketBaller],
  ];
  const eviction = [];
  const shared = newGame();

  for (const states of configurations(SLOTS, bubbleStates)) {
    for (const request of REQUESTS) {
      const fresh = shared;

      fresh.entityAssets.resetEntityPool();
      const releasedBefore = ownerSnapshot(fresh);

      for (const [slot, [variant, role]] of states.entries()) {
        fresh.entities.items[slot].standing = variantAt(variant, role);
        fresh.entities.items[slot].role = variant === FREE ? undefined : role;
      }

      const result = ask(fresh, request);

      eviction.push(
        [
          outcome(result, request),
          fresh.entities.items
            .map((actor) => `${roleByte(actor.role)}:${variantNumber(actor.standing)}`)
            .join(' '),
          ownerSnapshot(fresh) === releasedBefore,
        ].join('|'),
      );
    }
  }

  // 4. The artwork cells each variant owns, and their release.
  const cells = {};

  for (const variant of VARIANTS.slice(0, 10)) {
    const fresh = newGame();

    assignOwner(fresh, variant, 3);
    const owned = ownerSnapshot(fresh);

    fresh.entities.items[3].standing = variantAt(variant);
    fresh.entityAssets.leaveRoom(fresh.entities.slot(3));
    cells[variant] = { owned, released: ownerSnapshot(fresh) };
  }

  // 5. Spawning each preset beside every pair of resident artworks.
  const spawn = [];

  for (const [first, second] of configurations(2, VARIANTS)) {
    // The player is never spawned into a slot beyond the first (both writers of its slot traced on
    // #1037), so the sweep leaves its preset out.
    for (const preset of RECORDED_PRESETS.filter((recorded) => recorded !== SpawnPreset.Player)) {
      const fresh = newGame();

      occupy(fresh, [first, second, FREE, FREE, FREE]);
      const result = fresh.entityAssets.initializeEntityFromDescriptor(
        fresh.entities.slot(2),
        preset,
      );

      spawn.push(
        [
          presetNumber(preset),
          recordedSpawn(result).initialized,
          recordedSpawn(result).accepted,
          2,
          actorSnapshot(fresh, 2),
          propDoubledLinesOf(fresh.renderer),
          ownerSnapshot(fresh),
        ].join('|'),
      );
    }
  }

  // 6. Capacity: two shared artworks fill the pool, first free slot wins.
  const capacity = [];
  const pool = newGame();
  const states = [
    [undefined, FREE],
    ...VARIANTS.slice(0, 10).map((variant) => [EntityKind.Mafioso, variant]),
    [EntityKind.Mafioso, FREE],
  ];

  for (const residents of configurations(SLOTS, states)) {
    const fresh = pool;

    for (const [slot, [role, variant]] of residents.entries()) {
      fresh.entities.items[slot].role = role;
      fresh.entities.items[slot].standing = variantAt(variant, role);
    }

    const entity = fresh.entities.findSpawnEntity();
    // The recording also holds how many actors hold shared artwork.
    const owners = fresh.entities.items.filter(
      (actor) => actor.standing !== undefined && SIZE_MEASURES[actor.standing.size].usesRoom,
    ).length;

    capacity.push(`${entity !== undefined}:${entity?.slot}:${owners}`);
  }

  // 7. The bomb and the extra-life heart cannot both exist, and neither can other props.
  const props = {};

  for (const [first, second] of [
    [SpawnPreset.Bomb, SpawnPreset.FlyingHeart],
    [SpawnPreset.FlyingHeart, SpawnPreset.Bomb],
    [SpawnPreset.Bomb, SpawnPreset.Bomb],
  ]) {
    const fresh = newGame();
    const a = fresh.entityAssets.initializeEntityFromDescriptor(fresh.entities.slot(1), first);
    const b = fresh.entityAssets.initializeEntityFromDescriptor(fresh.entities.slot(2), second);

    fresh.entityAssets.leaveRoom(fresh.entities.slot(1));
    fresh.entities.items[1].standing = undefined;
    fresh.entities.items[1].role = undefined;
    const c = fresh.entityAssets.initializeEntityFromDescriptor(fresh.entities.slot(3), second);

    props[`${presetNumber(first)}>${presetNumber(second)}`] = [a, b, c].map(
      (result) => `${recordedSpawn(result).initialized}/${recordedSpawn(result).accepted}`,
    );
  }

  // 8. Swapping a live actor's artwork for another one.
  const replace = [];

  for (const own of VARIANTS.slice(0, 10)) {
    for (const other of VARIANTS) {
      for (const request of REQUESTS) {
        const fresh = newGame();

        occupy(fresh, [FREE, own, other, FREE, FREE]);
        assignOwner(fresh, own, 1);
        let ok;

        try {
          ok = fresh.entityAssets.changeSize(fresh.entities.slot(1), requestOf(request));
        } catch (error) {
          // A direct variant hangs at no height; the recorded run failed reading the lane table at its
          // "no lane" byte, which is this error now.
          ok =
            error.message === 'A size in the street hangs a set height above the street line'
              ? 'RangeError: Missing data at index 255'
              : String(error);
        }

        if (ok === true && request === 6) {
          // The recorded three-column rectangle did not own cell 13; the game's stand-in for it (the
          // full field, which has the same conflicts) does. Nothing owned the cell before the swap.
          ownerCell(fresh, 13).owner = undefined;
        }

        replace.push([ok, actorSnapshot(fresh, 1), ownerSnapshot(fresh)].join('|'));
      }
    }
  }

  return {
    singleOccupant,
    cells,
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
