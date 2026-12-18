import { standardWalk } from '../dist/units/enemies/walks.js';
import { FAMILIES, unitPoses } from '../dist/units/families.js';
import { ENTER_FROM_RIGHT } from '../dist/streets/entry.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { hit } from '../dist/units/hit.js';
import { Impact } from '../dist/units/impact.js';
import { SpawnBehavior } from '../dist/units/action.js';
import { rolesOf } from '../dist/units/cast.js';
import { UNIT_CLASSES, unitSpawns } from './adapters/shipped.mjs';
import { Fighter } from '../dist/units/enemies/fighter.js';
import { startCast } from './adapters/play-stage.mjs';
import { step } from '../dist/units/shared/frames.js';
import { UnitKind } from '../dist/units/kinds.js';

// Proves a new enemy can be authored from a sprite set, moves, a hit and one behaviour class,
// and spawned by a scenario, without editing the engine, renderer or pool: every piece is
// registered through the definitions and the actor class list a game is constructed with.
const BRAWLER_KIND = 'brawler';
const BRAWLER_PRESET = 'brawler';
const MAFIOSO = rolesOf(FAMILIES)[UnitKind.Mafioso];
const poses = unitPoses[UnitKind.Mafioso].poses;
const LUNGE = step(poses.WalkUpright, { milliseconds: 111 });
const RECOVER = step(poses.WalkStep, { milliseconds: 111 });

/** Walks left on the mafioso's poses until the player is in reach, then strikes once and stops. */
class Brawler extends Fighter {
  static hit = hit(Impact.Combination, { height: 40, near: 24, far: 50, damage: 1 });

  starts = { [SpawnBehavior.Default]: () => this.approach() };

  *approach() {
    this.face('partner');
    this.react('interruptible', () => this.horizontalPlayerDistance() < 44, {
      create: () => this.lunge(),
    });

    for (;;) {
      yield* standardWalk(this);
    }
  }

  *lunge() {
    yield this.presentFrame(LUNGE);
    this.strike(Brawler.hit);
    yield this.presentFrame(RECOVER);
    yield this.remove();
  }
}

// Same sprites, artwork lanes and geometry as the mafioso.
const BRAWLER = {
  kinds: {
    [BRAWLER_KIND]: {
      unit: Brawler,
      size: MAFIOSO.size,
      sheet: UnitKind.Mafioso,
    },
  },
  spawns: {
    [BRAWLER_PRESET]: {
      role: BRAWLER_KIND,
      health: 2,
      entry: ENTER_FROM_RIGHT,
    },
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
  const brawler = stage.first(BRAWLER_KIND);

  assert.ok(game.units.unitOf(brawler) instanceof Brawler);
  assert.equal(brawler.standing.size, MAFIOSO.size);

  const startX = brawler.x;
  let walked = startX;
  const struck = [];

  for (let tick = 0; tick < 60; tick++) {
    stage.update();
    walked = Math.min(walked, brawler.x);

    if (stage.player.blow.by === Brawler.hit) {
      struck.push(tick);
    }
  }

  assert.ok(walked < startX, 'the brawler walked towards the player');
  assert.ok(struck.length > 0, "the brawler's hit reached the player");
  assert.ok(stage.player.health < 10, 'the hit cost the player health');
  assert.equal(brawler.role, undefined, 'the brawler left the scene');
  assert.equal(stage.present(BRAWLER_KIND), false);
});

test('the brawler is drawn from the mafioso sprite set', () => {
  const stage = scenario();

  stage.update();
  const brawler = stage.first(BRAWLER_KIND);
  const { sheet: wornSheet } = rolesOf([...FAMILIES, BRAWLER])[BRAWLER_KIND];

  assert.equal(wornSheet, UnitKind.Mafioso);
  assert.ok(Object.values(unitPoses[UnitKind.Mafioso].poses).includes(brawler.shownPose));
});

test('registering the brawler leaves the shipped families untouched', () => {
  assert.equal(rolesOf(FAMILIES)[BRAWLER_KIND], undefined);
  assert.equal(UNIT_CLASSES[BRAWLER_KIND], undefined);
  assert.equal(unitSpawns[BRAWLER_PRESET], undefined);
});
