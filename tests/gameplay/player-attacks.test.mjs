import assert from 'node:assert/strict';
import test from 'node:test';
import { simulationSteps, STEP_MS } from '../../dist/timing.js';
import { Facing, headingOf } from '../../dist/units/facing.js';
import { headbutt } from '../../dist/sounds/index.js';
import { step } from '../../dist/units/shared/frames.js';
import { startCast } from '../adapters/play-stage.mjs';
import { unitKinds, unitSpawns } from '../adapters/shipped.mjs';

// Hold one known hurt box until impact. Black Belt can roll under a hit that catches
// him standing. Projectiles and non-combatants also have to survive the full matrix.
const stances = {
  thug: 'WalkLongStride',
  dribbler: 'DribbleBallByKnee',
  basketball: 'ThrownBasketball',
  granny: 'WalkLongStride',
  'granny-purse': 'ThrownPurse',
  gorilla: 'WalkKnucklesDown',
  banana: 'ThrownBanana',
  bulldog: 'HopCrouched',
  'black-belt': 'RollSideways',
  bruiser: 'WalkLongStride',
  biker: 'RideLeaningForward',
  shorty: 'WalkFeetTogether',
  'bomb-drop': 'WalkFeetTogether',
  'brute-bubble': 'BubbleBrute',
  'exclamation-bubble': 'BubbleExclamation',
  'nice-dog-bubble': 'BubbleNiceDog',
  'damn-kids-bubble': 'BubbleDamnKids',
  'good-kitty-bubble': 'BubbleGoodKitty',
  'here-kitty-bubble': 'BubbleHereKitty',
  'girl-name-bubble': 'BubbleCandy',
  'flying-heart': 'HeartWingsUp',
  bomb: 'BombFuseLong',
  businessman: 'WalkLongStride',
  'old-man': 'WalkLongStride',
  cat: 'HopCrouched',
  'cat-lady': 'WalkLongStride',
  pimp: 'WalkLongStride',
  'street-girl': 'WalkLongStride',
  stiletto: 'ThrownStiletto',
  'brick-phone': 'ThrownPhone',
};

const standing = [
  'thug',
  'businessman',
  'pimp',
  'dribbler',
  'granny',
  'old-man',
  'cat-lady',
  'street-girl',
  'gorilla',
  'bruiser',
  'guard',
];
const counter = { damage: 0, points: 0, playerDamage: 1 };
/** Nobody to hit: a blow that lands on them scores nothing. */
const unrewarded = ['old-man', 'cat', 'cat-lady'];

// The player faces right. Each attack uses an actual street binding. Attempts and
// successful contacts are distinct, including grabs with no damage or points.
const attacks = {
  punchCombo: {
    street: 1,
    button: 'up',
    attempts: [56],
    damage: 2,
    points: 150,
    targets: [
      'thug',
      'businessman',
      'pimp',
      'dribbler',
      'granny',
      'old-man',
      'cat-lady',
      'street-girl',
      'gorilla',
      'bruiser',
    ],
  },
  headbutt: {
    street: 1,
    button: 'right',
    attempts: [111],
    damage: 1,
    points: 225,
    targets: [
      'thug',
      'businessman',
      'pimp',
      'granny',
      'old-man',
      'cat-lady',
      'street-girl',
      'gorilla',
      'bruiser',
      'guard',
    ],
  },
  spinKick: {
    street: 1,
    button: 'left',
    attempts: [389],
    damage: 2,
    points: 150,
    targets: standing,
  },
  earClap: {
    street: 13,
    button: 'up',
    attempts: [167],
    damage: 2,
    points: 150,
    // The dribbler's head is out of reach of the palms.
    targets: [
      'thug',
      'businessman',
      'pimp',
      'granny',
      'old-man',
      'cat-lady',
      'street-girl',
      'gorilla',
      'bruiser',
    ],
  },
  uppercut: {
    street: 11,
    button: 'up',
    attempts: [222],
    damage: 2,
    points: 350,
    targets: standing,
  },
  dustKick: {
    street: 12,
    button: 'right',
    attempts: [167],
    damage: 0,
    points: 10,
    // Dirt is no blow: the ones to leave alone do not so much as blink at it. It falls short of
    // the dribbler's eyes, and the gorilla does not mind it.
    targets: standing.filter(
      (kind) => !['old-man', 'cat-lady', 'dribbler', 'gorilla'].includes(kind),
    ),
  },
  slap: {
    street: 11,
    button: 'right',
    attempts: [111],
    damage: 1,
    points: 25,
    targets: [...standing, 'biker'],
    // Like the flying kick, the other light blow, it takes a biker off his bike.
    exceptions: { biker: { damage: 10, points: 500 } },
  },
  lowGrab: {
    street: 1,
    button: 'down',
    attempts: [56],
    damage: 0,
    points: 0,
    targets: [
      'thug',
      'businessman',
      'pimp',
      'dribbler',
      'granny',
      'old-man',
      'cat-lady',
      'street-girl',
      'gorilla',
      'bruiser',
      'bulldog',
      'cat',
      'bomb',
    ],
    // Caught, the cat goes home and the player is paid for it.
    exceptions: {
      bulldog: { damage: 3, points: 50 },
      cat: { points: 1000 },
      bomb: { points: 500 },
    },
  },
  swingOpponent: {
    street: 2,
    button: 'up',
    attempts: [56],
    damage: 4,
    points: 575,
    targets: standing,
    exceptions: {
      thug: { damage: 3 },
      'old-man': { damage: 3 },
      'cat-lady': { damage: 3 },
      'street-girl': { damage: 3 },
    },
  },
  kneeDrive: {
    street: 2,
    button: 'right',
    attempts: [56],
    damage: 1,
    points: 25,
    // He cannot pull the dribbler's head down to his knee.
    targets: standing.filter((kind) => kind !== 'dribbler'),
    // A hand laid on the old man is answered with the cane as soon as he is let go.
    exceptions: { bruiser: { playerDamage: 5 }, 'old-man': { playerDamage: 1 } },
  },
  risingLowBlow: {
    street: 3,
    button: 'up',
    attempts: [167, 222, 278, 333, 389, 444, 500],
    damage: 2,
    points: 175,
    targets: standing,
    exceptions: {
      thug: { contact: 222 },
      businessman: { contact: 222 },
      pimp: { contact: 222 },
      dribbler: { contact: 278 },
    },
  },
  turningKnee: {
    street: 3,
    button: 'right',
    attempts: [111],
    damage: 2,
    points: 220,
    targets: standing,
  },
  overheadThrow: {
    street: 4,
    button: 'up',
    attempts: [56],
    damage: 1,
    points: 20,
    targets: standing,
    exceptions: { bruiser: counter },
  },
  twoHandedPunch: {
    street: 4,
    button: 'right',
    attempts: [222],
    damage: 2,
    points: 350,
    targets: standing,
  },
  jumpKick: {
    street: 5,
    button: 'up',
    attempts: [278, 333, 389, 444],
    damage: 1,
    points: 25,
    targets: [...standing, 'biker'],
    exceptions: { biker: { damage: 10, points: 0 } },
  },
  piledriver: {
    street: 5,
    button: 'right',
    attempts: [56],
    damage: 2,
    points: 425,
    targets: [
      'thug',
      'businessman',
      'pimp',
      'dribbler',
      'granny',
      'old-man',
      'cat-lady',
      'street-girl',
      'bruiser',
    ],
    exceptions: { bruiser: counter },
  },
};

test('the attack matrix covers every player hit and every other shipped unit', () => {
  assert.deepEqual(Object.keys(attacks).sort(), Object.keys(unitKinds.player.hits).sort());
  assert.deepEqual(['player', ...Object.keys(stances)].sort(), Object.keys(unitKinds).sort());
});

// Primary poses and recovery times. Extra drawings within a pose are checked separately.
const ready = 'fighting-stance';
const grab = 'grab-arms-extended';
const lean = 'grab-lean-back';
const poses = {
  punchCombo: [
    [0, 'combo-first-punch'],
    [167, ready],
    [278, 'combo-second-punch'],
    [444, ready],
  ],
  earClap: [
    [0, 'ear-clap-arms-wide'],
    [111, 'ear-clap-palms-meet'],
    [333, ready],
  ],
  uppercut: [
    [0, 'uppercut-crouch'],
    [167, 'uppercut-rise'],
    [389, ready],
  ],
  dustKick: [
    [0, 'dust-kick-foot-back'],
    [111, 'dust-kick-scuff'],
    [333, ready],
  ],
  slap: [
    [0, 'slap-hand-back'],
    [56, 'slap-across'],
    [222, ready],
  ],
  headbutt: [
    [0, grab],
    [333, lean],
    [500, 'headbutt-impact'],
    [667, lean],
    [833, ready],
  ],
  spinKick: [
    [0, 'spin-kick-windup'],
    [111, 'spin-kick-knee-raised'],
    [222, 'spin-kick-turn'],
    [333, 'spin-kick-leg-extended'],
    [556, ready],
  ],
  lowGrab: [
    [0, 'low-grab-hands-open'],
    [56, 'low-grab-hands-closed'],
    [222, 'low-grab-hands-open'],
    [389, ready],
  ],
  swingOpponent: [
    [0, grab],
    [56, lean],
    [278, 'turn-back-to-camera'],
    [500, lean],
    [944, ready],
  ],
  kneeDrive: [
    [0, grab],
    [167, 'knee-drive-arms-bent'],
    [278, ready],
  ],
  risingLowBlow: [
    [0, ready],
    [111, 'rising-low-blow-knee-bent'],
    [500, ready],
  ],
  turningKnee: [
    [0, grab],
    [278, lean],
    [444, 'turning-knee-strike'],
    [611, ready],
  ],
  overheadThrow: [
    [0, grab],
    [167, lean],
    [278, 'overhead-lift-bent-arms'],
    [444, 'overhead-lift-straight-arms'],
    [611, 'overhead-lift-bent-arms'],
    [722, grab],
    [833, ready],
  ],
  twoHandedPunch: [
    [0, 'two-handed-punch-windup'],
    [111, 'two-handed-punch-lunge'],
    [333, ready],
  ],
  jumpKick: [
    [0, 'jump-knees-tucked'],
    [222, 'jump-kick-leg-extended'],
    [444, 'jump-knees-tucked'],
    [667, 'slam-crouch'],
    [778, ready],
  ],
  piledriver: [
    [0, grab],
    [167, lean],
    [278, 'overhead-lift-straight-arms'],
    [500, 'jump-knees-tucked'],
    [611, 'slam-crouch'],
    [667, ready],
  ],
};

for (const [name, move] of Object.entries(attacks)) {
  test(`${name} animation through contact, recovery and a missed attack`, () => {
    const hit = attack(name, move, 'thug', stances.thug, 48);
    const miss = attack(name, move, 'thug', stances.thug, 140);

    assert.deepEqual(hit.animation, poses[name], 'on contact');

    if (name === 'headbutt') {
      assert.deepEqual(hit.shakes, [500]);
      // The thud of the butt is asked for at contact and released as the pose ends.
      assert.deepEqual(hit.rumble, [
        ['play', 500],
        ['stop', 667],
      ]);
      assert.deepEqual(miss.shakes, []);
      assert.deepEqual(miss.rumble, []);
    }

    let missed = poses[name];

    if (missed[0][1] === grab) {
      missed = [
        [0, grab],
        [move.attempts[0], ready],
      ];
    } else if (name === 'twoHandedPunch') {
      missed = [
        [0, 'two-handed-punch-windup'],
        [111, 'two-handed-punch-lunge'],
        [222, ready],
      ];
    }

    assert.deepEqual(miss.animation, missed, 'out of reach');
  });

  for (const [target, pose] of Object.entries({ ...stances, guard: 'GuardFistsRaised' })) {
    const kind = target === 'guard' ? 'black-belt' : target;

    test(`${name} against ${kind} in ${pose} at close range and out of reach`, () => {
      const close = attack(name, move, kind, pose, 48).result;
      const lands = move.targets.includes(target);
      const expected = move.exceptions?.[target];

      assert.deepEqual(
        close.contacts,
        lands ? [expected?.contact ?? move.attempts[0]] : [],
        'contact times (ms)',
      );
      assert.equal(close.damage, lands ? (expected?.damage ?? move.damage) : 0, 'target damage');
      assert.equal(
        close.points,
        lands ? (expected?.points ?? (unrewarded.includes(target) ? 0 : move.points)) : 0,
        'points',
      );

      assert.equal(close.playerDamage, expected?.playerDamage ?? 0, 'counter damage');

      const far = attack(name, move, kind, pose, 140).result;

      assert.deepEqual(
        far,
        { contacts: [], damage: 0, points: 0, playerDamage: 0 },
        'out of reach',
      );
    });
  }
}

function attack(name, move, kind, stance, distance) {
  const preset = Object.keys(unitSpawns).find((key) => unitSpawns[key].role === kind);
  const x = 96 + distance;
  const stage = startCast({ cast: [{ preset, x }], playerX: 96, streetIndex: move.street - 1 });
  const { game } = stage;
  const [player, target] = game.playfield.units.present();
  const pose = unitKinds[kind].poses.poses[stance];

  assert.ok(pose, stance);
  target.appearAt({ x, y: target.state.y, facing: Facing.Left });
  target.beginBehavior({
    *create() {
      for (;;) {
        yield target.presentFrame(step(pose, { stop: true }));
      }
    },
  });
  stage.update(simulationSteps(167));
  const health = target.state.health;
  const playerHealth = stage.player.health;
  const buttons = new Set(['attack', move.button]);

  game.keyboard.heldButtons = () => buttons;

  const attempts = [];
  const contacts = [];
  const start = stage.updates;
  const strike = player.strike;

  player.strike = (hit, origin) => {
    assert.equal(hit, unitKinds.player.hits[name], 'button selected a different move');
    const ms = Math.round((stage.updates - start) * STEP_MS);

    attempts.push(ms);
    const landed = strike(hit, origin);

    if (landed) {
      contacts.push(ms);
    }

    return landed;
  };

  // Release before a second move can start. The biker finishes his crash after
  // the kick has ended, while a thrown opponent takes damage on landing.
  const animation = [];
  const shakes = [];
  const rumble = [];
  let time = 0;

  for (const request of ['play', 'stop']) {
    const ask = game.audio[request];

    game.audio[request] = (sound, ...rest) => {
      if (sound === headbutt) {
        rumble.push([request, time]);
      }

      ask(sound, ...rest);
    };
  }

  for (let i = 0; i < simulationSteps(kind === 'biker' ? 1333 : 1000); i++) {
    if (i === simulationSteps(167)) {
      buttons.clear();
    }

    time = Math.round(i * STEP_MS);
    stage.update();
    const pose = stage.player.shownPose?.image?.split('/').at(-1);

    if (game.playfield.camera.shakeRequested) {
      shakes.push(time);
      game.playfield.camera.cancelShake();
    }

    if (pose !== animation.at(-1)?.[1]) {
      animation.push([time, pose]);
    }
  }

  assert.deepEqual(attempts, move.attempts, 'active attack times (ms)');

  return {
    animation,
    shakes,
    rumble,
    result: {
      contacts,
      damage: health - target.state.health,
      points: game.session.active.score,
      playerDamage: playerHealth - stage.player.health,
    },
  };
}

for (const [name, streetIndex, button] of [
  ['overhead lift', 3, 'up'],
  ['piledriver', 9, 'forward'],
]) {
  for (const facing of [Facing.Right, Facing.Left]) {
    const side = facing === Facing.Right ? 'right' : 'left';

    test(`leaning back for the ${name} to the ${side}, he keeps hold of whom he caught`, () => {
      for (const kind of ['thug', 'dribbler', 'granny', 'bruiser']) {
        const preset = Object.keys(unitSpawns).find((key) => unitSpawns[key].role === kind);
        const stage = startCast({ cast: [{ preset, x: 250 }], playerX: 200, streetIndex });
        const { game, player } = stage;
        const [hero, target] = game.playfield.units.present();
        const pose = unitKinds[kind].poses.poses[stances[kind]];
        const right = facing === Facing.Right;

        hero.appearAt({ x: 200, y: player.y, facing });
        player.direction = headingOf(facing);
        target.appearAt({
          x: right ? 248 : 168,
          y: target.state.y,
          facing: right ? Facing.Left : Facing.Right,
        });
        target.beginBehavior({
          *create() {
            for (;;) {
              yield target.presentFrame(step(pose, { stop: true }));
            }
          },
        });
        stage.update(simulationSteps(167));

        const buttons = new Set(['attack', button === 'forward' ? side : button]);
        const apart = [];

        game.keyboard.heldButtons = () => buttons;

        for (let i = 0; i < simulationSteps(500); i++) {
          stage.update();

          if (player.shownPose?.image === 'player/grab-lean-back') {
            apart.push(Math.abs(target.state.x - player.x));
          }
        }

        assert.equal(apart.length, simulationSteps(111), `${kind}: he leans back`);
        assert.equal(new Set(apart).size, 1, `${kind}: ${apart.join(' then ')} apart`);
      }
    });
  }
}

for (const delay of [444, 1333, 2778]) {
  test(`low grab at ${delay} ms throws Shorty's live bomb clear before the blast`, () => {
    const stage = startCast({ cast: [{ preset: 'shorty', x: 150 }], playerX: 100 });

    stage.update(simulationSteps(delay));
    assert.ok(stage.present('bomb'));
    const buttons = new Set(['attack', 'down']);

    stage.game.keyboard.heldButtons = () => buttons;
    stage.update(simulationSteps(167));
    buttons.clear();
    assert.equal(stage.game.session.active.score, 500);
    assert.ok(stage.present('bomb'), 'the bomb is still bouncing');
    stage.update(simulationSteps(4000));
    assert.equal(stage.present('bomb'), false);
    assert.equal(stage.player.health, 10);
    assert.equal(stage.game.playfield.camera.shakeRequested, false);
  });
}

for (const street of [3, 5]) {
  test(`street ${street} reads held attacks relative to facing and keeps the last order on conflicting keys`, () => {
    const stage = startCast({ streetIndex: street - 1, cast: [] });
    const hero = stage.game.playfield.units.unitOf(stage.player);
    const { keyboard } = stage.game;

    stage.player.facing = Facing.Right;
    keyboard.press('Enter');
    keyboard.press('ArrowRight');
    hero.control.lastSelection = hero.readSelection();
    assert.equal(hero.commandUnchanged(), true);

    stage.player.facing = Facing.Left;
    assert.equal(hero.commandUnchanged(), false, 'right is now a backward attack');
    keyboard.press('ArrowLeft');
    assert.equal(hero.commandUnchanged(), true, 'opposing directions keep the previous attack');
    keyboard.release('ArrowRight');
    assert.equal(hero.commandUnchanged(), true, 'left now means forward');
    keyboard.release('Enter');
    assert.equal(hero.commandUnchanged(), false, 'release ends the hold');
  });
}
