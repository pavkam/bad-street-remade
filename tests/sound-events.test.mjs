import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import * as sounds from '../dist/sounds/index.js';
import { simulationSteps } from '../dist/timing.js';
import { SpawnBehavior } from '../dist/units/action.js';
import { Facing } from '../dist/units/facing.js';
import { hit } from '../dist/units/hit.js';
import { Impact } from '../dist/units/impact.js';
import * as moves from '../dist/units/player.js';
import { step } from '../dist/units/shared/frames.js';
import { startCast } from './adapters/play-stage.mjs';
import { unitKinds } from './adapters/shipped.mjs';

// The sound each thing that happens in a game asks for. A cue that a change of unit code drops,
// renames or moves shows here by name. How each cue sounds is checked in
// tests/browser-e2e/sound-fingerprints.spec.mjs.

const NAMES = new Map(Object.entries(sounds).map(([name, sound]) => [sound, name]));
/** The reasons given with the cues asked for in any scenario of this file. */
const reasons = new Set();
const cues = new Set();

/** Write down what the game asks of its sound, a repeated request once with its count. */
function listen(game) {
  const heard = [];
  let ringing;
  const note = (what) => {
    const last = heard.at(-1);

    if (last?.what === what) {
      last.times++;
    } else {
      heard.push({ what, times: 1 });
    }
  };

  const { play, stop } = game.audio;
  const { requestShake } = game.playfield.camera;

  game.audio.play = (sound, reason) => {
    note(NAMES.get(sound) ?? 'an unnamed sound');
    cues.add(NAMES.get(sound));
    reasons.add(reason);
    play(sound, reason);

    if (sound.loop) {
      ringing = sound;
    }
  };

  game.audio.stop = (sound) => {
    // Only a held loop is still sure to be ringing when its owner stops it.
    if (ringing === sound) {
      ringing = undefined;
      note(`stop ${NAMES.get(sound)}`);
    }

    stop(sound);
  };

  // The screen's shake brings its own noise (tests/frame-shake.test.mjs).
  game.playfield.camera.requestShake = () => {
    note('shake');
    requestShake();
  };

  return () => heard.map(({ what, times }) => (times > 1 ? `${what} x${times}` : what)).join(', ');
}

function run(stage, milliseconds) {
  for (let count = simulationSteps(milliseconds); count > 0; count--) {
    stage.update();
    stage.game.audio.tick();
  }
}

const unitsOf = (stage) => stage.game.playfield.units.present();

/** A fighter, a thug unless another is named, that stands still where the player can reach him. */
function standingThug(x = 144, preset = 'thug-from-right') {
  const stage = startCast({ cast: [{ preset, x }], playerX: 96 });
  const [player, thug] = unitsOf(stage);
  const { poses } = unitKinds[preset === 'bruiser' ? 'bruiser' : 'thug'].poses;
  const pose = poses.WalkLongStride ?? Object.values(poses)[0];

  thug.appearAt({ x, y: thug.state.y, facing: Facing.Left });
  thug.beginBehavior({
    *create() {
      for (;;) {
        yield thug.presentFrame(step(pose, { stop: true }));
      }
    },
  });
  // He takes what comes and does not answer, so a move is heard by itself.
  const { sound } = thug;

  thug.strike = () => false;
  thug.sound = (cue, reason) => {
    if (cue !== sounds.slash && cue !== sounds.knifeThrust) {
      sound(cue, reason);
    }
  };

  run(stage, 167);

  return { stage, player, thug };
}

/** The player performs one of his moves on a thug within reach, or too far to be caught. */
function playerMove(move, x, { milliseconds = 3000, releaseAfter } = {}) {
  const { stage, player } = standingThug(x);
  const heard = listen(stage.game);

  player.beginBehavior({ create: () => moves[move](player) });
  run(stage, releaseAfter ?? milliseconds);

  if (releaseAfter !== undefined) {
    // A new command lets go of a hold that lasts as long as its command.
    stage.game.keyboard.heldButtons = () => new Set(['left']);
    run(stage, milliseconds - releaseAfter);
  }

  return heard();
}

/** A blow of one kind reaches the player. */
function playerStruck(impact, { health } = {}) {
  const { stage, player, thug } = standingThug();

  if (health !== undefined) {
    player.state.health = health;
  }

  const heard = listen(stage.game);

  player.receiveHit(thug, hit(impact, { height: 32, near: 0, far: 40, damage: 1 }));
  run(stage, 6000);

  return heard();
}

/** One enemy or prop, left to act; `act` starts what it is to do. */
function alone(
  preset,
  { x = 200, playerX = 96, milliseconds = 6000, act, behavior, untouchable = false, random } = {},
) {
  const stage = startCast({
    cast: behavior === undefined ? [{ preset, x }] : [],
    playerX,
    random,
  });

  if (behavior !== undefined) {
    stage.game.playfield.spawn(stage.game.cast.spawns[preset], behavior);
  }

  const heard = listen(stage.game);
  const [player, unit] = unitsOf(stage);

  if (untouchable) {
    player.receiveHit = () => {};
  }

  act?.(unit, stage);
  run(stage, milliseconds);

  return heard();
}

const doing = (method) => (unit) => unit.beginBehavior({ create: () => unit[method]() });
const struck = (impact) => (unit, stage) =>
  unit.receiveHit(unitsOf(stage)[0], hit(impact, { height: 32, near: 0, far: 40, damage: 1 }));

/** The turn after the cat's entrance at which a spinning kick is out when it leaps. */
const KICK_AT_TURN = 12;

const EVENTS = {
  'standing jump and landing': () => playerMove('standingJump', 300),
  'running jump and landing': () => playerMove('runningJump', 300),
  punch: () => playerMove('punchCombo'),
  'two-handed punch': () => playerMove('twoHandedPunch'),
  slap: () => playerMove('slap'),
  'ear clap': () => playerMove('earClap'),
  uppercut: () => playerMove('uppercut'),
  'dust kick': () => playerMove('dustKick'),
  headbutt: () => playerMove('headbutt'),
  'low grab': () => playerMove('lowGrab'),
  'overhead throw': () =>
    playerMove('overheadThrow', 144, { milliseconds: 6000, releaseAfter: 2000 }),
  'lifting one too heavy': () => {
    const { stage, player } = standingThug(144, 'bruiser');
    const heard = listen(stage.game);

    player.beginBehavior({ create: () => moves.overheadThrow(player) });
    run(stage, 3000);

    return heard();
  },
  'flying kick': () => playerMove('jumpKick'),
  'knee drive': () => playerMove('kneeDrive'),
  piledriver: () => playerMove('piledriver'),
  swing: () => playerMove('swingOpponent'),
  'rising low blow': () => playerMove('risingLowBlow'),
  'spinning kick': () => playerMove('spinKick'),
  'turning knee': () => playerMove('turningKnee'),
  'headbutt at thin air': () => playerMove('headbutt', 300),
  'flying kick at thin air': () => playerMove('jumpKick', 300),
  'player struck down where he stands': () => playerStruck(Impact.Combination),
  'player spun round': () => playerStruck(Impact.Lift),
  'player thrown': () => playerStruck(Impact.Linked),
  'player thrown, out of stamina': () => playerStruck(Impact.Linked, { health: 1 }),
  'player slides': () => playerStruck(Impact.Knockdown),
  'player slides, out of stamina': () => playerStruck(Impact.Knockdown, { health: 1 }),
  'fighter shoved': () =>
    alone('thug-from-right', { x: 300, act: struck(Impact.Knockback), milliseconds: 600 }),
  'fighter hit low': () =>
    alone('thug-from-right', { x: 300, act: struck(Impact.Low), milliseconds: 600 }),
  'fighter hit in the air': () =>
    alone('thug-from-right', { x: 300, act: struck(Impact.Airborne), milliseconds: 600 }),
  "thug's thrust": () => alone('thug-from-right', { act: doing('upperThrust'), milliseconds: 500 }),
  "thug's overhead cut": () =>
    alone('thug-from-right', { act: doing('overheadSwing'), milliseconds: 700 }),
  "thug's crossing slash": () =>
    alone('thug-from-right', { act: doing('crossSlash'), milliseconds: 700 }),
  'businessman swings his briefcase': () =>
    alone('businessman', { act: doing('swingBriefcase'), milliseconds: 700 }),
  'cat leaps': () => alone('cat', { act: doing('leapAttack'), milliseconds: 700 }),
  'cat on the face': () => alone('cat', { x: 150, milliseconds: 5000 }),
  'cat leaps into a kick': () => {
    const stage = startCast({ cast: [{ preset: 'cat', x: 240 }] });
    const heard = listen(stage.game);

    for (let turn = 0; turn < KICK_AT_TURN + 12; turn++) {
      stage.game.keyboard.heldButtons = () =>
        new Set(turn >= KICK_AT_TURN && turn < KICK_AT_TURN + 4 ? ['attack', 'left'] : []);
      stage.update();
    }

    return heard();
  },
  'old man loses his temper for nothing': () =>
    alone('old-man-from-right', {
      x: 140,
      act: doing('outburst'),
      milliseconds: 1500,
      random: (limit) => limit - 1,
    }),
  'pimp pokes with his cane': () => alone('pimp', { act: doing('pokeCane'), milliseconds: 700 }),
  'pimp backhands': () => alone('pimp', { act: doing('backhand'), milliseconds: 700 }),
  'pimp calls a girl': () => alone('pimp', { x: 300, act: doing('callGirl'), milliseconds: 400 }),
  'girl blows her gum': () =>
    alone('street-girl-from-right', { act: doing('blowGum'), milliseconds: 1600 }),
  'girl swings her handbag': () =>
    alone('street-girl-from-right', { act: doing('swingHandbag'), milliseconds: 700 }),
  'girl throws her shoe': () =>
    alone('street-girl-from-right', { x: 300, act: doing('throwShoe'), milliseconds: 400 }),
  'old man swings his cane': () =>
    alone('old-man-from-right', { act: doing('swingCane'), milliseconds: 700 }),
  'businessman throws his phone': () =>
    alone('businessman', { x: 300, act: doing('throwPhone'), milliseconds: 400 }),
  'granny spins and throws her purse': () =>
    alone('granny-from-right', {
      milliseconds: 1500,
      act: (granny) =>
        granny.beginBehavior({
          *create() {
            yield* granny.turn();
            yield* granny.projectileAttack();
          },
        }),
    }),
  'granny spins again after her purse has landed': () =>
    alone('granny-from-right', {
      milliseconds: 2500,
      act: (granny) =>
        granny.beginBehavior({
          *create() {
            yield* granny.turn();
            yield* granny.projectileAttack();
            yield* granny.turn();
          },
        }),
    }),
  'bulldog barks': () => alone('bulldog', { act: doing('soundAttack'), milliseconds: 2000 }),
  'bulldog trots in': () => alone('bulldog', { x: 100, playerX: 250, milliseconds: 1000 }),
  'bulldog leaps and lands': () =>
    alone('bulldog', { x: 100, playerX: 250, act: doing('leapAttack'), milliseconds: 800 }),
  'bulldog trots off': () => alone('bulldog', { act: doing('whenTimedOut'), milliseconds: 1000 }),
  'bomb goes off': () =>
    alone('bomb', { playerX: 400, behavior: SpawnBehavior.Bomb, untouchable: true }),
  'biker struck off and crashing': () => alone('biker', { act: struck(Impact.Light) }),
  'biker coming back': () =>
    alone('biker', { behavior: SpawnBehavior.Default, x: 300, untouchable: true }),
  'gorilla swings his arms': () =>
    alone('gorilla', { act: doing('swingArms'), milliseconds: 1500 }),
  'gorilla throws a banana': () =>
    alone('gorilla', { x: 300, act: doing('jumpAttack'), milliseconds: 1500 }),
  'black belt punches high and level': () =>
    alone('black-belt', {
      milliseconds: 700,
      act: (blackBelt) =>
        blackBelt.beginBehavior({
          *create() {
            yield* blackBelt.diagonalBlast();
            yield* blackBelt.horizontalBlast();
          },
        }),
    }),
  'bruiser bumps with his belly': () => alone('bruiser', { act: doing('bump'), milliseconds: 500 }),
  'dribbler comes on': () => alone('dribbler', { x: 300, playerX: 20, milliseconds: 1000 }),
  'dribbler throws his ball': () =>
    alone('dribbler', {
      x: 300,
      milliseconds: 300,
      act: (dribbler) =>
        dribbler.beginBehavior({
          *create() {
            dribbler.launchBall();
            yield dribbler.refresh();
          },
        }),
    }),
  'dribbler goes off': () => alone('dribbler', { act: doing('whenTimedOut'), milliseconds: 1000 }),
  'shorty opens his coat': () =>
    alone('shorty', { act: doing('playerEncounter'), milliseconds: 300 }),
  'somebody unseen drops a bomb': () =>
    alone('bomb-drop', { act: doing('playerEncounter'), milliseconds: 300 }),
  'cat lady calls her cat': () =>
    alone('cat-lady-from-right', { x: 200, act: (lady) => lady.callCat(), milliseconds: 300 }),
  'gorilla jumps and lands': () =>
    alone('gorilla', {
      act: (gorilla) =>
        gorilla.beginBehavior({
          *create() {
            yield* gorilla.rise();
            yield* gorilla.comeDown();
          },
        }),
    }),
  'heart caught': () => alone('flying-heart', { x: 100, playerX: 96, milliseconds: 8000 }),
  'extra life earned': () => {
    const stage = startCast({ cast: [], playerX: 96 });
    const [player] = unitsOf(stage);
    const heard = listen(stage.game);

    // A life is earned only below the most a player can hold, at one of the winning scores.
    stage.game.session.active.lives = 1;
    player.award(player.game.rules.session.extraLifeBands[0].first);
    run(stage, 100);

    return heard();
  },
};

const EXPECTED = {
  'standing jump and landing': 'jump, landing',
  'running jump and landing': 'jump, landing',
  punch: 'punch',
  'two-handed punch': 'heavyPunch',
  slap: 'swing, slapHit',
  'ear clap': 'swing, earClapHit',
  uppercut: 'swing, uppercutHit',
  'dust kick': 'dustScuff',
  headbutt: 'grab, shake, headbutt',
  'low grab': 'grab, shove',
  'overhead throw': 'grab, fightCloud x7, stop fightCloud, overheadToss',
  // He answers with his belly.
  'lifting one too heavy': 'grab, shake, shove, bellyBump',
  'flying kick': 'leap, kick',
  'knee drive': 'grab, kneeDrive x14',
  piledriver: 'grab, slam',
  swing: 'grab, swing x6',
  'rising low blow': 'swing, kick',
  'spinning kick': 'swing, kick',
  'turning knee': 'grab, kick',
  'headbutt at thin air': '',
  'flying kick at thin air': 'leap',
  'player struck down where he stands': 'playerHurt',
  'player spun round': 'playerSpin, playerHurt',
  'player thrown': 'slam',
  'player thrown, out of stamina': 'playerDown',
  'player slides': 'slam',
  'player slides, out of stamina': 'playerDown',
  'fighter shoved': 'shove',
  'fighter hit low': 'kick',
  'fighter hit in the air': 'kick',
  "thug's thrust": 'knifeThrust',
  "thug's overhead cut": 'slash',
  "thug's crossing slash": 'slash',
  'businessman swings his briefcase': 'briefcase',
  'cat leaps': 'catYowl',
  'cat on the face': 'catYowl, catScreech x7',
  'cat leaps into a kick': 'swing, catYowl, kick',
  'old man loses his temper for nothing': 'cane, playerHurt',
  'pimp pokes with his cane': 'cane',
  'pimp backhands': 'slash',
  'pimp calls a girl': 'pimpWhistle',
  'girl blows her gum': 'gumPop',
  'girl swings her handbag': 'handbag',
  'girl throws her shoe': 'shoeWhistle',
  'old man swings his cane': 'cane',
  'businessman throws his phone': 'phoneRing',
  'granny spins and throws her purse': 'purseSpin x3, purseThrow, playerHurt',
  'granny spins again after her purse has landed':
    'purseSpin x3, purseThrow, purseSpin, playerHurt, purseSpin x2',
  'bulldog barks': 'bulldogBark x5',
  'bulldog trots in': 'dogClaws, dogPaws, dogClaws, dogPaws',
  'bulldog leaps and lands': 'dogLeap, dogPaws',
  'bulldog trots off': 'dogClaws, dogPaws, dogClaws, dogPaws, dogClaws, dogPaws',
  'bomb goes off': 'shake, explosion, slam',
  'biker struck off and crashing': 'shove, explosion',
  'biker coming back': 'motorcycleEngine x4',
  'gorilla swings his arms': 'gorillaSwing x6',
  'gorilla throws a banana': 'bananaThrow, landing, shake',
  'black belt punches high and level': 'karatePunch x2',
  'bruiser bumps with his belly': 'bellyBump',
  'dribbler comes on': 'ballBounce x2',
  'dribbler throws his ball': 'ballThrow',
  'dribbler goes off': 'ballBounce x2',
  'shorty opens his coat': 'coatFlap',
  'somebody unseen drops a bomb': '',
  'cat lady calls her cat': 'kittyCall',
  'gorilla jumps and lands': 'landing, shake',
  'heart caught': 'extraLife',
  'extra life earned': 'extraLife',
};

for (const [event, play] of Object.entries(EVENTS)) {
  test(`sound of: ${event}`, () => {
    assert.equal(play(), EXPECTED[event]);
  });
}

test('the events above reach every request for a sound in the game', () => {
  const sources = ['units', 'game'].flatMap((folder) =>
    readdirSync(new URL(`../src/${folder}/`, import.meta.url), { recursive: true })
      .filter((file) => file.endsWith('.ts'))
      .map((file) => readFileSync(new URL(`../src/${folder}/${file}`, import.meta.url), 'utf8')),
  );
  const asked = sources.flatMap((source) =>
    [...source.matchAll(/(?:\.sound|audio\.play)\(\s*[\w.]+,\s*'([^']+)'/g)].map(
      ([, reason]) => reason,
    ),
  );

  assert.ok(asked.length > 30);
  assert.deepEqual(
    [...new Set(asked)].filter((reason) => !reasons.has(reason)),
    [],
    'each request needs an event in this file',
  );
  // The theme and the screen's noise are asked for by the game itself, not by an event here.
  assert.deepEqual(
    Object.keys(sounds).filter((name) => !cues.has(name)),
    ['streetShake', 'streetTheme'],
    'each cue is asked for by some event',
  );
});
