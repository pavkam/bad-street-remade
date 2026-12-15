import { actorPoses } from '../dist/game/actors/sheets.js';
import { ENTER_FROM_RIGHT } from '../dist/game/entities/entry.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { Impact } from '../dist/game/actors/action.js';
import {
  ACTOR_CLASSES,
  actorSpawns,
  FAMILIES,
  interactionsOf,
  rolesOf,
} from '../dist/game/actors/families.js';
import { CombatantActor } from '../dist/game/actors/combatant.js';
import { SpawnPreset } from '../dist/game/entities/spawn-presets.js';
import { startCast } from './adapters/play-stage.mjs';
import { moves as MAFIOSO_MOVES } from '../dist/game/actors/mafioso/moves.js';
import { sheet } from '../dist/game/actors/mafioso/poses.js';
import { step } from '../dist/game/actors/shared/frames.js';
import { EntityKind } from '../dist/game/entities/kinds.js';
import { EntityRole } from '../dist/game/entities/entity-slots.js';

// Proves a new enemy can be authored from a sprite set, moves, a hit and one behaviour class,
// and spawned by a scenario, without editing the engine, renderer or pool: every piece is
// registered through the definitions and the actor class list a game is constructed with.
const BRAWLER_KIND = Object.keys(EntityKind).length;
const BRAWLER_PRESET = Object.keys(SpawnPreset).length / 2;
const BRAWLER_HIT = interactionsOf(FAMILIES).length;
const MAFIOSO = rolesOf(FAMILIES)[EntityKind.Mafioso];
const poses = sheet.poses;
const LUNGE = step(poses.WalkUpright, { hold: 2 });
const RECOVER = step(poses.WalkStep, { hold: 2 });

/** Walks left on the mafioso's poses until the player is in reach, then strikes once and stops. */
class BrawlerActor extends CombatantActor {
  initialBehavior() {
    return this.select(this.approach.bind(this), 'spawn:default');
  }

  *approach() {
    this.face('linked');
    this.react('interruptible', () => this.horizontalPlayerDistance() < 44, {
      create: () => this.strike(),
    });

    for (;;) {
      for (const frame of MAFIOSO_MOVES.walk.stride) {
        yield this.presentFrame(frame);
      }
    }
  }

  *strike() {
    yield this.presentFrame(LUNGE);
    this.interact({ definition: BRAWLER_HIT, anchor: null });
    yield this.presentFrame(RECOVER);
    yield this.remove();
  }
}

// Same sprites, artwork lanes and geometry as the mafioso.
const BRAWLER = {
  kinds: {
    [BRAWLER_KIND]: {
      actor: BrawlerActor,
      artwork: MAFIOSO.artwork,
      sheet: EntityKind.Mafioso,
    },
  },
  spawns: {
    [BRAWLER_PRESET]: {
      role: BRAWLER_KIND,
      health: 2,
      entry: ENTER_FROM_RIGHT,
    },
  },
  hits: {
    [BRAWLER_HIT]: { impact: Impact.Combination, height: -40, near: 24, far: 50, damage: 1 },
  },
};

function scenario() {
  return startCast({
    families: [...FAMILIES, BRAWLER],
    cast: [{ preset: BRAWLER_PRESET, x: 300 }],
  });
}

test('a brawler authored from poses, moves, a hit and one class walks, strikes and leaves', () => {
  const stage = scenario();
  const { game } = stage;
  const brawler = game.entities.items[1];

  assert.equal(brawler.role, BRAWLER_KIND);
  assert.ok(game.actors.get(1) instanceof BrawlerActor);
  assert.equal(brawler.artwork, MAFIOSO.artwork);

  const startX = brawler.x;
  let walked = startX;
  const struck = [];

  for (let tick = 0; tick < 60; tick++) {
    stage.update();
    walked = Math.min(walked, game.entities.items[1].x);

    if (game.entities.items[0].struckBy === game.actorContext.interactions[BRAWLER_HIT]) {
      struck.push(tick);
    }
  }

  assert.ok(walked < startX, 'the brawler walked towards the player');
  assert.ok(struck.length > 0, "the brawler's hit reached the player");
  assert.ok(game.entities.items[0].health < 10, 'the hit cost the player health');
  assert.equal(game.entities.items[1].role, EntityRole.Unused, 'the brawler left the scene');
});

test('the brawler is drawn from the mafioso sprite set', () => {
  const stage = scenario();
  const { game } = stage;

  stage.update();
  const brawler = game.entities.items[1];
  const { sheet: wornSheet } = rolesOf([...FAMILIES, BRAWLER])[BRAWLER_KIND];

  assert.equal(wornSheet, EntityKind.Mafioso);
  assert.ok(Object.values(actorPoses[EntityKind.Mafioso].poses).includes(brawler.shownPose));
});

test('registering the brawler leaves the shipped families untouched', () => {
  assert.equal(rolesOf(FAMILIES).length, BRAWLER_KIND);
  assert.equal(Object.keys(ACTOR_CLASSES).length, BRAWLER_KIND);
  assert.equal(actorSpawns[BRAWLER_PRESET], undefined);
  assert.equal(interactionsOf(FAMILIES).length, BRAWLER_HIT);
});
