import assert from 'node:assert/strict';
import test from 'node:test';
import { simulationSteps, STEP_MS } from '../../dist/timing.js';
import { purseProgress } from '../../dist/units/enemies/granny.js';
import { Facing, headingOf } from '../../dist/units/facing.js';
import { STRAIGHT_THROW } from '../../dist/units/projectiles/projectile.js';
import { startCast, startStreet } from '../adapters/play-stage.mjs';
import { bringIn, moveTo } from '../adapters/street-units.mjs';
import { SpawnBehavior } from '../../dist/units/action.js';
import { unitKinds, unitSpawns } from '../adapters/shipped.mjs';
import { gorilla, throwingBananas } from '../../dist/units/enemies/gorilla.js';
import { SHIPPED_STREETS } from '../../dist/streets/shipped-streets.js';

// Each stroke is [milliseconds, hit, connected]. A second contact can replace the
// pending reaction. Check what the player actually loses independently.
const attacks = [
  [
    'thug-from-right',
    'overheadSwing',
    [
      [111, 'outerStrike', false],
      [278, 'upperCut', true],
      [389, 'lowerCut', false],
    ],
    1,
  ],
  ['thug-from-right', 'upperThrust', [[167, 'upperCut', true]], 1],
  ['thug-from-right', 'lowerThrust', [[167, 'lowerCut', true]], 2],
  [
    'thug-from-right',
    'crossSlash',
    [
      [56, 'outerStrike', false],
      [167, 'upperCut', true],
      [222, 'lowerCut', true],
      [278, 'lowerCut', false],
      [333, 'upperCut', false],
      [333, 'outerStrike', false],
    ],
    2,
  ],
  [
    'gorilla',
    'swingArms',
    [
      [167, 'arms', true],
      [333, 'arms', false],
    ],
    3,
  ],
  [
    'bulldog',
    'nearAttack',
    [
      [167, 'bite', false],
      [222, 'bite', true],
    ],
    3,
  ],
  [
    'black-belt',
    'walk',
    [
      [222, 'roll', true],
      [333, 'roll', false],
      [444, 'roll', false],
    ],
    0,
    'turn-back-to-camera',
  ],
  [
    'black-belt',
    'diagonalBlast',
    [
      [167, 'diagonal', true],
      [222, 'diagonal', true],
    ],
    2,
  ],
  [
    'black-belt',
    'horizontalBlast',
    [
      [167, 'horizontal', true],
      [222, 'horizontal', true],
    ],
    1,
  ],
  [
    'bruiser',
    'bump',
    [
      [278, 'belly', true],
      [333, 'belly', true],
      [389, 'belly', false],
    ],
    5,
  ],
  ['biker', 'fallingRecovery', [[56, 'ride', true]], 5, 'knockdown-face-down'],
  ['basketball', null, [[56, 'ball', true]], 4],
  [
    'banana',
    null,
    [
      [56, 'banana', false],
      [111, 'banana', true],
    ],
    2,
  ],
  ['granny-purse', null, [[56, 'straight throw', true]], 2],
  ['businessman', 'swingBriefcase', [[222, 'briefcase', true]], 2],
  ['old-man-from-right', 'swingCane', [[333, 'cane', true]], 1],
  ['pimp', 'pokeCane', [[222, 'cane', true]], 1],
  ['pimp', 'backhand', [[167, 'backhand', true]], 2],
  ['street-girl-from-right', 'swingHandbag', [[222, 'handbag', true]], 1],
  // The gum takes a second to swell.
  ['street-girl-from-right', 'blowGum', [[1000, 'gum', true]], 1, 'knockback-leaning', 1300],
  [
    'stiletto',
    null,
    [
      [56, 'heel', false],
      [111, 'heel', true],
    ],
    1,
  ],
  [
    'cat',
    'nearAttack',
    [
      [167, 'scratch', false],
      [222, 'scratch', true],
    ],
    1,
    // It does not knock him back: it stays on his face.
    'cat-on-face-first',
  ],
  [
    'brick-phone',
    null,
    [
      [56, 'phone', false],
      [111, 'phone', true],
    ],
    1,
  ],
  ['invisible-projectile', null, [[56, 'straight throw', true]], 2],
];

test('every declared enemy strike has a contact test', () => {
  // The heart contacts the player in the real pickup scenario below, and the ball the dribbler
  // answers with in tests/gameplay/out-of-reach.test.mjs.
  const covered = new Set(['flying-heart/touch', 'basketball/inTheFace']);

  for (const [preset, , strokes] of attacks) {
    for (const [, hit] of strokes) {
      if (hit !== 'straight throw') {
        covered.add(`${unitSpawns[preset].role}/${hit}`);
      }
    }
  }

  const declared = Object.entries(unitKinds).flatMap(([kind, unit]) =>
    kind === 'player' ? [] : Object.keys(unit.hits ?? {}).map((hit) => `${kind}/${hit}`),
  );

  assert.deepEqual(covered, new Set(declared));
});

for (const [
  preset,
  move,
  expected,
  damage,
  reaction = 'knockback-leaning',
  milliseconds = 500,
] of attacks) {
  test(`${preset} ${move ?? 'flight'} against the player checks each contact and the resulting reaction`, () => {
    const stage = startCast({ playerX: 96, cast: [{ preset, x: 144 }] });
    const [player, actor] = stage.game.playfield.units.present();
    const kind = actor.state.role;
    const health = stage.player.health;
    const hits = new Map(
      Object.entries(unitKinds[kind].hits ?? {}).map(([name, hit]) => [hit, name]),
    );

    hits.set(STRAIGHT_THROW.hit, 'straight throw');
    // Put projectiles at throwing height. The launch tests below use the owner's
    // real timing, hands and aim instead of this common contact distance.
    const height = {
      basketball: 190,
      banana: 190,
      'granny-purse': 216,
      'brick-phone': 216,
      stiletto: 216,
      'invisible-projectile': 216,
    };

    actor.appearAt({ x: 144, y: height[kind] ?? actor.state.y, facing: Facing.Left });
    actor.state.direction = headingOf(Facing.Left);

    if (move) {
      actor.beginBehavior({ create: () => actor[move]() });
    }

    const contacts = [];
    const strike = actor.strike;

    actor.strike = (hit, origin) => {
      const landed = strike(hit, origin);

      contacts.push([Math.round(stage.updates * STEP_MS), hits.get(hit), landed]);

      return landed;
    };

    const seen = new Set();

    for (let i = 0; i < simulationSteps(milliseconds); i++) {
      stage.update();
      seen.add(player.sprite()?.image);
    }

    assert.deepEqual(contacts, expected);
    assert.equal(health - stage.player.health, damage);
    assert.ok(seen.has(`player/${reaction}`), `expected ${reaction}, saw ${[...seen].join(', ')}`);

    if (!move) {
      assert.equal(actor.removed, true, 'projectile disappears after contact');
    }
  });
}

const low = () => 0;
const high = (limit) => limit - 1;

// Follow the owner's first launch through removal and the delayed player reaction.
// Each scenario gives the launch and removal times in ms, then the final health.
for (const [owner, x, random, companion, launch, removal, health] of [
  ['dribbler', 240, high, 'basketball', 278, 556, 6],
  ['dribbler', 240, low, 'basketball', 278, 1111, 10],
  ['gorilla', 180, low, 'banana', 500, 889, 8],
  ['gorilla', 180, high, 'banana', 500, 1056, 8],
  ['granny-from-right', 300, high, 'granny-purse', 1333, 1833, 8],
  ['shorty', 150, low, 'bomb', 222, 3611, 5],
  ['shorty', 150, high, 'flying-heart', 222, 1667, 10],
]) {
  test(`${owner} launches ${companion} with ${random.name} rolls and leaves the player at ${health} health`, () => {
    const stage = startCast({ playerX: 100, cast: [{ preset: owner, x }], random });
    const { game } = stage;
    const actor = game.playfield.units.present()[1];

    if (owner === 'gorilla') {
      actor.beginBehavior({ create: () => actor.jumpAttack() });
    }

    if (owner === 'granny-from-right') {
      const purse = game.session.active.unitProgress(purseProgress);

      purse.progress = 24;
      purse.lastSeen = 24;
    }

    if (companion === 'flying-heart') {
      stage.player.health = 5;
    }

    const lifetime = [];
    const drawings = new Set();
    let present = false;

    for (let i = 0; i < simulationSteps(removal + 167); i++) {
      stage.update();

      if (stage.present(companion) !== present) {
        present = !present;
        lifetime.push(Math.round(i * STEP_MS));
      }

      if (present) {
        const unit = game.playfield.units.unitOf(stage.first(companion));
        const image = unit.sprite()?.image;

        if (image) {
          drawings.add(image);
        }
      }
    }

    assert.deepEqual(lifetime, [launch, removal], 'arrival and removal times (ms)');
    assert.equal(stage.player.health, health);
    assert.equal(game.session.active.score, companion === 'flying-heart' ? 1000 : 0);
    assert.ok(drawings.size, `missing ${companion} artwork`);

    if (companion === 'bomb') {
      assert.ok(drawings.has('shorty/bomb-explosion'));
      assert.equal(game.playfield.camera.shakeRequested, true);
    }
  });
}

test('the high knife stroke that misses a standing player catches him in a jump', () => {
  const stage = startCast({ playerX: 96, cast: [{ preset: 'thug-from-right', x: 136 }] });
  const actor = stage.game.playfield.units.present()[1];

  stage.game.keyboard.heldButtons = () => new Set(['up']);
  stage.update(simulationSteps(389));
  actor.appearAt({ x: 136, y: actor.state.y, facing: Facing.Left });
  actor.beginBehavior({ create: () => actor.overheadSwing() });
  const strike = actor.strike;
  const landed = [];

  actor.strike = (hit, origin) => {
    const contact = strike(hit, origin);

    if (contact) {
      landed.push(hit);
    }

    return contact;
  };

  stage.update(simulationSteps(444));
  assert.deepEqual(landed, [unitKinds.thug.hits.outerStrike]);
  assert.equal(stage.player.health, 9);
});

for (const move of ['jumpAttack', 'leap']) {
  test(`a gorilla ${move} shakes the street once`, () => {
    const stage = startCast({ playerX: 100, cast: [{ preset: 'gorilla', x: 180 }] });
    const { camera } = stage.game.playfield;
    const actor = stage.game.playfield.units.present()[1];
    const shakes = [];

    actor.beginBehavior({ create: () => actor[move]() });

    for (let i = 0; i < simulationSteps(2500); i++) {
      stage.update();

      if (camera.shakeRequested) {
        shakes.push(i);
        camera.cancelShake();
      }
    }

    assert.equal(shakes.length, 1, 'one shake');
  });
}

// The throw has to be seen coming: the banana stays on screen long enough to react to,
// whichever way it happens to fall, and still reaches a player who stands there.
for (const phase of [0, 1, 2, 3]) {
  test(`a banana thrown from mid range is in sight before it hits, falling at rate ${phase}`, () => {
    const stage = startCast({
      playerX: 100,
      cast: [{ preset: 'gorilla', x: 220 }],
      random: (limit) => (limit === 4 ? phase : 0),
    });
    const actor = stage.game.playfield.units.present()[1];
    const { health } = stage.player;
    let seen = 0;

    actor.beginBehavior({ create: () => actor.jumpAttack() });

    for (let i = 0; i < simulationSteps(2000) && stage.player.health === health; i++) {
      stage.update();

      if (stage.present('banana')) {
        const banana = stage.game.playfield.units.unitOf(stage.first('banana'));

        seen += banana.sprite()?.image ? 1 : 0;
      }
    }

    assert.equal(health - stage.player.health, 2);
    assert.ok(seen >= simulationSteps(350), `drawn for ${seen} updates`);
  });
}

/** A repeatable random source, so a street plays the same on every run. */
function seeded(seed) {
  let state = seed;

  return (limit) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;

    return Math.floor((state / 4294967296) * limit);
  };
}

// Streets two and four: their gorillas walk in and never throw, however long the player waits.
// Street two's last gorilla has room to walk in, so that one starts from the last restart point, past
// his mark.
for (const [streetIndex, checkpoint, percent] of [
  [1, 2, 95],
  [3, 0, 0],
]) {
  for (const seed of [3, 4, 6, 9]) {
    test(`no banana flies on street ${streetIndex + 1}, seed ${seed}`, () => {
      const stage = startStreet({ streetIndex, checkpoint, random: seeded(seed) });
      const { camera } = stage.game.playfield;
      let near = 0;

      stage.update();
      moveTo(stage.game.playfield.units.unitOf(stage.player), 100);
      camera.worldColumn = SHIPPED_STREETS[streetIndex].columnAt(percent);

      for (let i = 0; i < simulationSteps(20000); i++) {
        stage.update();
        stage.player.health = 10;
        const distance = stage.present('gorilla') ? stage.first('gorilla').x - stage.player.x : 0;

        near += distance >= 66 && distance < 170 ? 1 : 0;
        assert.ok(!stage.present('banana'), `a banana at update ${i}`);
      }

      assert.ok(near > 0, 'a gorilla came within throwing range');
    });
  }
}

// Street nine opens with two gorillas; the first walks in as usual and the street has him throw.
// The patrolling one is taken out, so that the throw is the walking one's.
for (const seed of [3, 4, 6, 9]) {
  test(`street nine's walking gorilla throws a banana, seed ${seed}`, () => {
    const stage = startStreet({ streetIndex: 8, random: seeded(seed) });
    const { units } = stage.game.playfield;

    assert.notEqual(
      stage.until(() => stage.withKind('gorilla').length === 2),
      null,
    );
    const [walking, patrolling] = stage.withKind('gorilla');

    units.leave(patrolling);
    moveTo(units.unitOf(stage.player), 100);
    assert.notEqual(
      stage.until(() => {
        stage.player.health = 10;

        return stage.present('banana');
      }, simulationSteps(8000)),
      null,
    );
    const distance = walking.x - stage.player.x;

    assert.ok(distance >= 66 && distance < 170, `thrown from ${distance} units`);
  });
}

// Street seven's first gorilla guards the fight at its mark, so the view starts past it.
for (const seed of [3, 4, 6, 9]) {
  test(`a banana flies on street seven, seed ${seed}`, () => {
    const stage = startStreet({ streetIndex: 6, random: seeded(seed) });

    stage.update();
    moveTo(stage.game.playfield.units.unitOf(stage.player), 100);
    stage.game.playfield.camera.worldColumn = SHIPPED_STREETS[6].columnAt(70);
    assert.notEqual(
      stage.until(() => {
        stage.player.health = 10;

        return stage.present('banana');
      }, simulationSteps(20000)),
      null,
    );
  });
}

/** Runs a stretch's script to its end, every wait answered at once, and lists how gorillas entered. */
function gorillaBehaviors(street, stretch) {
  const behaviors = [];
  const done = () => [];
  const scene = {
    street,
    spawn(cast, label, options = {}) {
      if (cast === gorilla) {
        behaviors.push(options.behavior ?? SpawnBehavior.Default);
      }

      return [];
    },
    *focus(label, body) {
      yield* body(scene);
    },
    arriveAt: done,
    defeated: () => false,
    waitPast: () => false,
    waitForEnemies: () => false,
    repeatThrough: () => false,
    repeatWhileEnemiesRemain: () => false,
    triggerEnemyTimeouts: () => {},
  };
  const script = stretch.play(scene);

  let step = script.next(false);

  while (!step.done) {
    step = script.next(false);
  }

  return behaviors;
}

test('every gorilla of streets seven and nine throws, and none of streets two and four', () => {
  const streets = [1, 3, 6, 8].map((streetIndex) => {
    const street = SHIPPED_STREETS[streetIndex];
    const behaviors = street.checkpoints.flatMap((stretch) => gorillaBehaviors(street, stretch));

    return [streetIndex + 1, [...new Set(behaviors)].sort()];
  });

  assert.deepEqual(streets, [
    [2, ['default']],
    [4, ['default']],
    [7, ['patrol']],
    [9, ['patrol', 'throwing-approach']],
  ]);
});

test('a gorilla within reach swings its arms and throws nothing', () => {
  const stage = startCast({ playerX: 100, cast: [{ preset: 'gorilla', x: 150 }] });

  stage.update(simulationSteps(400));
  assert.ok(!stage.present('banana'));
});

// Random draws of zero refuse every chance, so only the throw he always makes is left.
/** A player at 100 and a gorilla at 220 that entered as the given street behaviour has him. */
function facingGorilla(behavior) {
  const stage = startCast({ playerX: 100, cast: [] });

  bringIn(stage.game, 'gorilla', { behavior, at: 220 });

  return stage;
}

test('a gorilla of an early street walks up to the player and throws nothing', () => {
  const stage = facingGorilla(SpawnBehavior.Default);

  for (let i = 0; i < simulationSteps(6000); i++) {
    stage.update();
    assert.ok(!stage.present('banana'));
  }
});

test('a patrolling gorilla still throws once he stalks the player after his leap', () => {
  const stage = facingGorilla(SpawnBehavior.Patrol);
  const actor = stage.game.playfield.units.present()[1];

  actor.beginBehavior({ create: () => actor.stalk() });
  assert.notEqual(
    stage.until(() => stage.present('banana'), simulationSteps(3000)),
    null,
  );
});

test('a gorilla throws the first time the player is some way off, then only by chance', () => {
  const stage = facingGorilla(throwingBananas.behavior);
  let throws = 0;
  let flying = false;

  for (let i = 0; i < simulationSteps(6000); i++) {
    stage.update();
    throws += !flying && stage.present('banana') ? 1 : 0;
    flying = stage.present('banana');
  }

  assert.equal(throws, 1);
});

test('a throw refused for want of room is made again on a later walk', () => {
  const stage = facingGorilla(throwingBananas.behavior);
  const thing = bringIn(stage.game, 'bomb', { behavior: SpawnBehavior.Bomb, at: 330 });
  const [, gorilla] = stage.states;
  const ground = gorilla.y;

  assert.notEqual(
    stage.until(() => gorilla.y < ground),
    null,
    'he jumps although the room is taken',
  );
  stage.until(() => gorilla.y === ground);
  assert.ok(!stage.present('banana'));
  stage.game.playfield.units.leave(thing.state);
  assert.notEqual(
    stage.until(() => stage.present('banana'), simulationSteps(3000)),
    null,
  );
});
