import assert from 'node:assert/strict';
import test from 'node:test';
import { ActionMode, Impact, SpawnBehavior } from '../dist/game/actors/action.js';
import { CombatantActor } from '../dist/game/actors/combatant.js';
import { EffectActor } from '../dist/game/actors/effect.js';
import {
  ACTOR_CLASSES,
  actorSpawns,
  claimIds,
  FAMILIES,
  rolesOf,
} from '../dist/game/actors/families.js';
import { moves as MAFIOSO_MOVES } from '../dist/game/actors/mafioso/moves.js';
import { sheet as MAFIOSO_SHEET } from '../dist/game/actors/mafioso/poses.js';
import { step } from '../dist/game/actors/shared/frames.js';
import { actorPoses } from '../dist/game/actors/sheets.js';
import { ENTER_AT_OWNER, ENTER_FROM_RIGHT } from '../dist/game/entities/entry.js';
import { EntityRole } from '../dist/game/entities/entity-slots.js';
import { EntityKind } from '../dist/game/entities/kinds.js';
import { startCast } from './adapters/play-stage.mjs';
import { traceMove } from './adapters/move-trace.mjs';

// The second worked enemy of docs/authoring-enemies.md: it throws a projectile of its own kind and
// jumps on an arc of its own, written from the guide with nothing of the engine edited. The first,
// the brawler of synthetic-enemy.test.mjs, strikes in reach.
const ids = claimIds(FAMILIES, {
  kinds: ['hopper', 'spark'],
  presets: ['hopper', 'spark'],
  hits: ['spark'],
});
const poses = MAFIOSO_SHEET.poses;
const heart = actorPoses[EntityKind.FlyingHeart].poses;

/** The Hopper's moves: a throw and a jump (rows per update, negative is up; the arc ends where it began). */
const moves = {
  throwSpark: {
    windUp: step(poses.WalkWide, { hold: 3, stop: true }),
    release: step(poses.WalkUpright, { hold: 3 }),
    spark: {
      preset: ids.presets.spark,
      behavior: SpawnBehavior.Default,
      xOffset: 24,
      yOffset: -40,
      inheritFacing: true,
    },
    recover: step(poses.WalkStep, { hold: 2 }),
  },
  jump: {
    crouch: step(poses.WalkWide, { hold: 2, ground: true, stop: true }),
    ascent: [-14, -8, -4, -2, 0].map((shift) => step(poses.WalkUpright, { shift, speed: 6 })),
    descent: [2, 4, 8, 14].map((shift) => step(poses.WalkStep, { shift, speed: 6 })),
    land: step(poses.WalkWide, { hold: 2, ground: true, stop: true }),
  },
  spark: {
    flight: step(heart.Winged, { speed: 14 }),
    hit: { definition: ids.hits.spark, anchor: null },
  },
};

class HopperActor extends CombatantActor {
  initialBehavior() {
    return this.select(this.approach.bind(this), 'spawn:default');
  }

  *approach() {
    this.face('linked');
    this.react('interruptible', () => this.horizontalPlayerDistance() < 120, {
      create: () => this.attack(),
    });

    for (;;) {
      yield* this.presentFrames(MAFIOSO_MOVES.walk.stride);
    }
  }

  *attack() {
    yield this.presentFrame(moves.throwSpark.windUp);
    yield this.presentFrame(moves.throwSpark.release);
    this.spawn(moves.throwSpark.spark);
    yield this.presentFrame(moves.throwSpark.recover);
    yield this.presentFrame(moves.jump.crouch);
    yield* this.presentFrames(moves.jump.ascent);
    yield* this.presentFrames(moves.jump.descent);
    yield this.presentFrame(moves.jump.land);
    yield this.remove();
  }
}

class SparkActor extends EffectActor {
  initialBehavior() {
    return this.select(this.fly.bind(this), 'spawn:default');
  }

  *fly() {
    // A thrown thing cannot be hit or redirected on its way, like every shipped projectile.
    this.state.actionMode = ActionMode.Locked;
    this.react('always', () => this.clearBoundaryModeAndCheckExitBand(), {
      create: () => this.removeParticle(),
    });

    do {
      yield this.presentFrame(moves.spark.flight);
    } while (!this.interact(moves.spark.hit));

    yield this.remove();
  }
}

const HOPPER = {
  kinds: {
    [ids.kinds.hopper]: {
      actor: HopperActor,
      artwork: rolesOf(FAMILIES)[EntityKind.Mafioso].artwork,
      sheet: EntityKind.Mafioso,
    },
    [ids.kinds.spark]: {
      actor: SparkActor,
      artwork: rolesOf(FAMILIES)[EntityKind.FlyingHeart].artwork,
      sheet: EntityKind.FlyingHeart,
    },
  },
  spawns: {
    [ids.presets.hopper]: { role: ids.kinds.hopper, health: 2, entry: ENTER_FROM_RIGHT },
    [ids.presets.spark]: { role: ids.kinds.spark, health: 1, entry: ENTER_AT_OWNER },
  },
  hits: {
    [ids.hits.spark]: { impact: Impact.Combination, height: -40, near: 0, far: 20, damage: 1 },
  },
};

function scenario() {
  return startCast({
    families: [...FAMILIES, HOPPER],
    cast: [{ preset: ids.presets.hopper, x: 300 }],
  });
}

test('the hopper throws a spark of its own kind that flies at the player and hurts', () => {
  const stage = scenario();
  const sparkSlots = [];
  let hurtAt = null;

  for (let tick = 0; tick < 80; tick++) {
    stage.update();

    const [spark] = stage.withKind(ids.kinds.spark);

    if (spark !== undefined) {
      sparkSlots.push(spark.x);
    }

    if (hurtAt === null && stage.player.health < 10) {
      hurtAt = tick;
    }
  }

  assert.ok(stage.game.actors.get(1) instanceof HopperActor || !stage.present(ids.kinds.hopper));
  assert.ok(sparkSlots.length > 1, 'a spark was thrown');
  assert.ok(sparkSlots.at(-1) < sparkSlots[0], 'it flew towards the player (left, decreasing x)');
  assert.notEqual(hurtAt, null, 'it hurt the player');
  assert.equal(stage.player.health, 9, 'for the one damage of its hit');
  assert.equal(stage.present(ids.kinds.spark), false, 'and is gone after the hit');
});

test('a spark that misses flies on and leaves the screen', () => {
  const stage = scenario();

  stage.player.y = 90; // out of the spark's height
  let seen = false;

  for (let tick = 0; tick < 120; tick++) {
    stage.update();
    seen ||= stage.present(ids.kinds.spark);
  }

  assert.ok(seen);
  assert.equal(stage.present(ids.kinds.spark), false);
  assert.equal(stage.player.health, 10);
});

test('the hopper leaves the ground on its arc and comes down where it started', () => {
  const trace = traceMove({
    families: [...FAMILIES, HOPPER],
    cast: [{ preset: ids.presets.hopper, x: 300 }],
    kind: ids.kinds.hopper,
    updates: 70,
  });
  const rows = trace.map(({ y }) => y);
  const ground = rows[0];
  const peak = Math.min(...rows);

  assert.equal(ground - peak, 28, 'rises the 14 + 8 + 4 + 2 rows of the ascent');
  assert.equal(rows.at(-1), ground, 'and lands on the ground again');
  assert.ok(trace.length < 70, 'then leaves');
});

test('the new kinds are registered without touching the shipped ones', () => {
  const game = scenario().game;

  assert.equal(game.entities.items[1].role, ids.kinds.hopper);
  assert.equal(rolesOf([...FAMILIES, HOPPER])[ids.kinds.spark].sheet, EntityKind.FlyingHeart);
  assert.equal(Object.keys(ACTOR_CLASSES).length, ids.kinds.hopper);
  assert.equal(actorSpawns[ids.presets.hopper], undefined);
  assert.notEqual(EntityRole.Unused, ids.kinds.hopper);
});
