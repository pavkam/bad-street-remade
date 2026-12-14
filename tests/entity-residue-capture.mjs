import { createHash } from 'node:crypto';
import { GameComponents } from '../dist/game/components.js';

// Records the entity pool's starting state, the sprite-channel assignment of every artwork
// variant, and the slot, timeout and counting rules over a fixed pseudo-random pool, so the
// byte idioms around them can be retyped without changing an outcome.
function lcg(seed) {
  let state = seed >>> 0;

  return (limit) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;

    return Math.floor((state / 2 ** 32) * limit);
  };
}

function plain(value) {
  return JSON.parse(JSON.stringify(value, (key, item) => (key === 'game' ? undefined : item)));
}

function digest(parts) {
  const hash = createHash('sha256');

  for (const part of parts) {
    hash.update(`${part}\n`);
  }

  return hash.digest('hex');
}

function newGame() {
  return new GameComponents(undefined, () => 0);
}

export function captureEntityResidue() {
  const game = newGame();
  const start = plain(game.entities);

  // Sprite channels for every variant, from a role or from a direct action (high bit set).
  const channels = [];
  const requests = [
    ...Array.from({ length: 20 }, (_, role) => role),
    128,
    129,
    130,
    135,
    160,
    200,
    254,
    255,
  ];

  for (const variant of [...Array.from({ length: 10 }, (_, index) => index), 255]) {
    for (const request of requests) {
      const fresh = newGame();

      let result;

      try {
        result = fresh.assetActions.configureEntityAssetAndActions(variant, request);
      } catch (error) {
        result = String(error);
      }

      channels.push(
        JSON.stringify([
          variant,
          request,
          result,
          fresh.renderer.spriteChoices,
          fresh.renderer.spriteActions,
        ]),
      );
    }
  }

  // Pool rules over pseudo-random pools.
  const random = lcg(371);
  const pool = newGame();
  const rules = { free: [], timeouts: [], counts: [], conflicts: [] };

  for (let round = 0; round < 20000; round++) {
    pool.entities.timeoutPrescaler = [0, 1, 2, 16, random(256)][random(5)];
    pool.entities.playerEntitySlot = random(5);

    for (const actor of pool.entities.items) {
      actor.role = random(3) === 0 ? 255 : [128, 200, random(20)][random(3)];
      actor.timeout = [0, 1, 2, 255, random(256)][random(5)];
      actor.timeoutTrigger = random(2);
      actor.descriptorKind = random(22);
    }

    rules.free.push(JSON.stringify(pool.entities.findFreeEntitySlot()));
    rules.counts.push(
      JSON.stringify([
        pool.entities.countActiveNonplayerEntities(),
        pool.entities.countActiveEntitiesAndKindMatches(random(300)),
      ]),
    );
    pool.entities.advanceEntityTimeouts();
    rules.timeouts.push(
      JSON.stringify([
        pool.entities.timeoutPrescaler,
        pool.entities.items.map(({ timeout, timeoutTrigger }) => [timeout, timeoutTrigger]),
      ]),
    );

    for (const controls of [random(256), random(32)]) {
      rules.conflicts.push(JSON.stringify(pool.entities.classifyDirectionConflict(controls)));
    }
  }

  // The only result of the channel assignment that gameplay reads: whether the variant's channels
  // end in the short action bank. Pinned from the unmodified assignment, then kept when the
  // assignment itself is removed.
  const shortBanks = Array.from(
    { length: 10 },
    (_, variant) => newGame().assetActions.configureEntityAssetAndActions(variant, 135).shortBank,
  );

  return {
    start,
    shortBanks,
    channelCases: channels.length,
    channels: digest(channels),
    channelSample: channels.slice(0, 3),
    rules: Object.fromEntries(Object.entries(rules).map(([name, parts]) => [name, digest(parts)])),
  };
}
