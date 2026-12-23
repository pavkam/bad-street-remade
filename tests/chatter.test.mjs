// The small talk: speech bubbles that comment on the fight. They are picture only, a few a minute, one at
// a time, and drawn from their own random source, so a street plays the same with or without them.
import assert from 'node:assert/strict';
import test from 'node:test';
import artwork from '../dist/compiled-artwork.js';
import { game as createGame } from '../dist/game/game.js';
import { cast } from '../dist/playfield/cast.js';
import { streetScenery } from '../dist/playfield/drawing.js';
import {
  BUBBLE_TURNS,
  chatter,
  IDLE_TURNS,
  LULL_TURNS,
  OPENING_TURNS,
  PLAYER_LINES,
  QUIET_TURNS,
  UNIT_QUIET_TURNS,
} from '../dist/playfield/chatter.js';
import { SpawnBehavior } from '../dist/units/action.js';
import { enemy } from '../dist/units/declaration.js';
import { FAMILIES } from '../dist/units/families.js';
import { STEP_MS } from '../dist/timing.js';
import { cosmeticRandom } from '../dist/utils.js';
import { StopRun } from '../dist/testing/stop-run.js';
import { testHost } from '../dist/testing/test-host.js';
import { holdButtons } from './adapters/buttons.mjs';
import { startCast } from './adapters/play-stage.mjs';
import { bringIn } from './adapters/street-units.mjs';
import { font } from './adapters/node-font.mjs';
import { seededRandom } from './browser-e2e/seeded-random.mjs';

const KINDS = cast().kinds;
const POSES = KINDS.player.poses.poses;

/** A street of stand-ins: only what the small talk reads. */
function street(randomInteger = () => 0) {
  const units = [];
  const add = (role, x = role === 'player' ? 100 : 200) => {
    const state = {
      role,
      x,
      y: 236,
      health: 5,
      partner: undefined,
      standing: { size: KINDS[role].attributes.size },
      shownPose: { image: `${role}/stand` },
    };
    const unit = {
      state,
      definition: KINDS[role],
      sprite: () => ({ left: state.x, top: 150 }),
    };

    units.push(unit);

    return unit;
  };

  const player = add('player');
  const talk = chatter({
    units: {
      present: () => units.filter(({ state }) => state.role !== undefined),
      player: player.state,
      unitOf: (state) => units.find((unit) => unit.state === state),
    },
    pictures: artwork.bubbles,
    randomInteger,
  });
  const turns = (count) => {
    for (let turn = 0; turn < count; turn++) {
      talk.turn();
    }
  };

  return { talk, add, player, turns, units };
}

/** Knock `unit` for one point of health and let the small talk see it. */
function hurt(play, unit) {
  unit.state.health--;
  play.talk.turn();
}

test('an enemy remarks on a hit, after the opening quiet and only for a moment', () => {
  const play = street();
  const thug = play.add('thug');

  play.turns(2);
  hurt(play, thug);
  assert.equal(play.talk.bubble, undefined, 'a street opens in silence');

  play.turns(OPENING_TURNS);
  hurt(play, thug);
  assert.equal(play.talk.bubble?.speaker, thug);
  assert.equal(play.talk.bubble.word, 'yikes');

  play.turns(BUBBLE_TURNS);
  assert.equal(play.talk.bubble, undefined);
});

test('the street keeps quiet between bubbles and a speaker stays quiet for longer', () => {
  const play = street();
  const thug = play.add('thug');
  const granny = play.add('granny', 200);

  play.turns(OPENING_TURNS);
  hurt(play, thug);
  assert.equal(play.talk.bubble?.speaker, thug);
  hurt(play, granny);
  assert.equal(play.talk.bubble.speaker, thug, 'one bubble at a time');

  play.turns(BUBBLE_TURNS);
  hurt(play, granny);
  assert.equal(play.talk.bubble, undefined, 'the street is still quiet');

  play.turns(QUIET_TURNS);
  hurt(play, thug);
  assert.equal(play.talk.bubble, undefined, 'the thug has had his say');
  hurt(play, granny);
  assert.equal(play.talk.bubble?.word, 'rude');

  play.turns(UNIT_QUIET_TURNS);
  hurt(play, thug);
  assert.equal(play.talk.bubble?.speaker, thug);
});

test('an enemy on top of the player holds its tongue, so the words are not taken for his', () => {
  const play = street();
  const thug = play.add('thug', 120);

  play.turns(OPENING_TURNS);
  hurt(play, thug);
  assert.equal(play.talk.bubble, undefined);
});

test('an enemy the player has in a long attack says nothing until he lets go', () => {
  const play = street();
  const thug = play.add('thug');

  play.turns(OPENING_TURNS);
  play.player.state.target = thug.state;
  play.player.state.holdState = 'selected';
  hurt(play, thug);
  assert.equal(play.talk.bubble, undefined, 'held, it has no breath for a remark');

  play.player.state.holdState = 'released';
  hurt(play, thug);
  assert.equal(play.talk.bubble?.speaker, thug, 'let go, it speaks again');
});

test('nobody speaks from the right edge, where a bubble has no room', () => {
  const play = street();
  const thug = play.add('thug', 320);

  play.turns(OPENING_TURNS);
  hurt(play, thug);
  assert.equal(play.talk.bubble, undefined);
});

test('an unlucky draw keeps a unit quiet', () => {
  const play = street(() => 99);
  const thug = play.add('thug');

  play.turns(OPENING_TURNS);
  hurt(play, thug);
  assert.equal(play.talk.bubble, undefined);
});

test('the player comments on a fall, on a swing at nothing and on standing about', () => {
  const fall = street();

  fall.turns(OPENING_TURNS);
  fall.player.state.shownPose = POSES.KnockdownFaceDown;
  fall.talk.turn();
  assert.equal(fall.talk.bubble?.word, 'oof');

  const whiff = street();

  whiff.turns(OPENING_TURNS);
  whiff.talk.swung(whiff.player.state, false);
  whiff.talk.turn();
  assert.equal(whiff.talk.bubble?.word, 'confused');

  const crowded = street();

  crowded.add('thug', 150);
  crowded.turns(OPENING_TURNS);
  crowded.talk.swung(crowded.player.state, false);
  crowded.talk.turn();
  assert.equal(crowded.talk.bubble, undefined, 'a miss beside an enemy is just a miss');

  const unseen = street();

  unseen.add('bomb-drop', 150).state.shownPose = KINDS['bomb-drop'].poses.poses.WalkFeetTogether;
  unseen.turns(OPENING_TURNS);
  unseen.talk.swung(unseen.player.state, false);
  unseen.talk.turn();
  assert.equal(unseen.talk.bubble?.word, 'confused', 'nobody can be seen beside him');

  const idle = street();

  idle.player.state.shownPose = POSES.FightingStance;
  idle.turns(IDLE_TURNS - 1);
  assert.equal(idle.talk.bubble, undefined);
  idle.talk.turn();
  assert.equal(idle.talk.bubble?.word, 'meh');
});

test('whoever threw the thing gets the last laugh, and a bomb worries the player', () => {
  const purse = street();
  const granny = purse.add('granny', 250);

  // Another granny has nothing to laugh at.
  purse.add('granny', 220);
  const thrown = purse.add('granny-purse', 120);

  thrown.state.partner = granny.state;

  purse.turns(OPENING_TURNS);
  purse.talk.swung(thrown.state, true);
  // The purse is gone by the time its blow costs him anything.
  thrown.state.role = undefined;
  hurt(purse, purse.player);
  assert.equal(purse.talk.bubble, undefined, 'the clock draining him is no hit');
  purse.player.state.shownPose = POSES.KnockbackLeaning;
  hurt(purse, purse.player);
  assert.equal(purse.talk.bubble?.speaker, granny);
  assert.equal(purse.talk.bubble.word, 'ha');

  const bomb = street();

  bomb.turns(OPENING_TURNS);
  bomb.add('bomb', 180);
  bomb.talk.turn();
  assert.equal(bomb.talk.bubble?.speaker, bomb.player);
  assert.equal(bomb.talk.bubble.word, 'yikes');
});

/** The places a thug's bubble is drawn at, at each of the `ages` since he spoke. */
function drawn(ages, { headTop = 150, view = { left: 0, top: 0 } } = {}) {
  const play = street();
  const thug = play.add('thug');

  play.turns(OPENING_TURNS);
  hurt(play, thug);

  const said = (OPENING_TURNS + 1) * STEP_MS;
  const head = () => ({ left: 200, top: headTop, width: 40, x: 200, mirrored: false });

  return ages.map((age) => {
    let place;
    const surface = { draw: (x, y, picture, size) => (place = { x, y, ...size }) };

    play.talk.draw(surface, head, view, said + age);

    return place;
  });
}

test('a bubble pops up, then rises and bobs by the clock, and shrinks away', () => {
  const [small, big, settled] = drawn([0, 60, 120]);

  assert.ok(small.width < settled.width && big.width > settled.width, 'small, over, settled');
  assert.ok(
    Math.abs(small.y + small.height - (settled.y + settled.height)) <= 2,
    'the tail stays put while it pops',
  );

  const ages = Array.from({ length: BUBBLE_TURNS - 7 }, (_, turn) => (turn + 2) * STEP_MS);
  const places = drawn(ages);

  assert.equal(new Set(places.map(({ x }) => x)).size, 1, 'over a speaker who stands, it holds');
  assert.ok(places[0].y - places.at(-1).y >= 10, 'it goes up');
  assert.ok(
    places.some(({ y }, n) => n > 0 && y > places[n - 1].y),
    'and bobs on the way',
  );
  assert.deepEqual(drawn(ages), places, 'the same times draw the same places');
  assert.deepEqual(drawn([-40]), drawn([0]), 'a picture from just before the turn shows the start');

  const end = BUBBLE_TURNS * STEP_MS;
  const [last, , gone] = drawn([end - 30, end - 200, end + 1]);

  assert.ok(last.width < settled.width, 'it shrinks at the end');
  assert.equal(gone, undefined, 'and is gone');

  // Once up it is in every picture until then: it never goes and comes back.
  const everyPicture = Array.from({ length: Math.floor(end / 8) }, (_, n) => n * 8);

  assert.ok(drawn(everyPicture).every(Boolean), 'no picture is without it');
});

test('a bubble stops rising below the HUD', () => {
  // The HUD covers 34 rows.
  for (const place of drawn([60, 200, 900, 1500], { headTop: 68 })) {
    assert.ok(place.y >= 34, `row ${place.y}`);
  }
});

test('a bubble stays where it was said, and is not cut off by the street’s own bubbles', () => {
  const play = street();
  const thug = play.add('thug');

  play.turns(OPENING_TURNS);
  hurt(play, thug);

  const places = [];
  const surface = { draw: (x, y) => places.push([x, y]) };
  let shown = true;
  let mirrored = false;
  let x = 200;
  const head = () => (shown ? { left: x - 10, top: 150, width: 40, x, mirrored } : undefined);
  const later = (OPENING_TURNS + 8) * STEP_MS;
  const draw = (left = 0) => play.talk.draw(surface, head, { left, top: 0 }, later);

  draw();
  x = 230;
  draw();
  // Turning on the spot moves the unit's origin across its picture, not the unit.
  x = 262;
  mirrored = true;
  draw();
  shown = false;
  draw(8);

  const [[start, y], walked, turned, gone] = places;

  assert.deepEqual(walked, [start, y], 'the speaker walks out from under it');
  assert.deepEqual(turned, [start, y], 'a turn does not throw it');
  assert.deepEqual(gone, [start - 8, y], 'the street carries it along as it scrolls');

  const scripted = street();
  const granny = scripted.add('granny');

  scripted.turns(OPENING_TURNS);
  hurt(scripted, granny);

  const remark = scripted.talk.bubble;

  assert.ok(remark, 'she remarks on the blow');
  scripted.add('speech-bubble', 130);
  scripted.talk.turn();
  assert.equal(scripted.talk.bubble, remark, 'a remark in the air finishes: it does not flash');
  scripted.turns(BUBBLE_TURNS + QUIET_TURNS);
  assert.equal(scripted.talk.bubble, undefined);
  hurt(scripted, scripted.player);
  assert.equal(scripted.talk.bubble, undefined, 'nobody starts small talk over her bubble');
});

test('while the street scrolls, a bubble stays over the spot where it was said', () => {
  const picture = { width: 20, height: 60 };
  // He stands on the street, so the scrolling carries him across the screen.
  const state = {
    role: 'thug',
    x: 200,
    y: 236,
    health: 5,
    motion: { speed: 0 },
    shownFrame: { framesLeft: 1 },
    shownPose: { image: 'thug/stand' },
    standing: { size: 'ordinary' },
  };
  const speaker = {
    state,
    definition: KINDS.thug,
    drawnPose: (shown) => shown,
    sprite: () => ({
      image: 'thug/stand',
      left: state.x,
      x: state.x,
      top: 150,
      bottom: 210,
      mirrored: false,
      turnOffset: 0,
      artScale: 1,
      verticalScale: 1,
    }),
  };
  const player = {
    state: { role: 'player', x: 60, health: 5 },
    definition: KINDS.player,
    drawnPose: () => undefined,
    sprite: () => undefined,
  };
  const units = {
    present: () => [speaker, player],
    player: player.state,
    unitOf: (wanted) => [speaker, player].find((unit) => unit.state === wanted),
  };
  const camera = { view: { left: 0, top: 0, width: 320, height: 200 } };
  const scenery = streetScenery({
    camera,
    units,
    pictures: new Map([['thug/stand', picture]]),
  });
  const talk = chatter({ units, pictures: artwork.bubbles, randomInteger: () => 0 });
  const apart = [];
  let speakerAt;
  let timeMs = 0;
  const surface = {
    view: () => surface,
    fill: () => {},
    draw: (x, y, drawn, size) => {
      if (drawn === picture) {
        speakerAt = x;
      } else if (size.width === drawn.width) {
        // The full-size bubble, after its pop.
        apart.push(x - speakerAt);
      }
    },
  };
  const turn = () => {
    timeMs += STEP_MS;
    talk.turn();
  };

  for (let count = 0; count < OPENING_TURNS; count++) {
    turn();
  }

  state.health--;
  turn();
  assert.equal(talk.bubble?.speaker, speaker);

  for (let count = 0; count < 20; count++) {
    // The camera takes a column every other turn, and what stands on the street moves back by it.
    camera.view = { ...camera.view, left: camera.view.left + (count % 2) * 8 };
    state.x -= (count % 2) * 8;

    for (const progress of [0.25, 0.5, 0.75, 1]) {
      scenery.draw(surface, undefined, progress, timeMs, talk.draw);
    }

    turn();
  }

  assert.ok(apart.length > 50, 'the bubble was drawn');
  assert.ok(camera.view.left >= 80, 'the camera scrolled');
  assert.ok(
    Math.max(...apart) - Math.min(...apart) < 1e-9,
    `${Math.min(...apart)} to ${Math.max(...apart)}`,
  );
});

test('in a lull a standing enemy heckles, never with the same word twice running', () => {
  const play = street();
  const thug = play.add('thug');
  const granny = play.add('granny', 220);

  granny.state.health = 0;
  play.turns(OPENING_TURNS + LULL_TURNS - 1);
  assert.equal(play.talk.bubble, undefined);
  play.talk.turn();
  assert.equal(play.talk.bubble?.speaker, thug, 'a beaten enemy does not heckle');

  const words = [play.talk.bubble.word];

  for (let turn = 0; words.length < 4; turn++) {
    assert.ok(turn < 2000, 'the thug goes on heckling');
    play.talk.turn();

    if (play.talk.bubble && play.talk.bubble.word !== words.at(-1)) {
      words.push(play.talk.bubble.word);
    }
  }
});

test('the player crows over a beaten enemy and grunts as he hoists one up', () => {
  const lift = street();

  lift.turns(OPENING_TURNS);
  lift.player.state.shownPose = POSES.OverheadLiftBentArms;
  lift.talk.turn();
  assert.equal(lift.talk.bubble?.speaker, lift.player);
  assert.equal(lift.talk.bubble.word, 'hmph');

  const knockout = street();
  // On top of the player, so the loser keeps quiet and the player has the word.
  const thug = knockout.add('thug', 120);

  thug.state.health = 1;
  knockout.turns(OPENING_TURNS);
  hurt(knockout, thug);
  assert.equal(knockout.talk.bubble?.speaker, knockout.player);
  assert.equal(knockout.talk.bubble.word, 'ha');
});

test('an enemy with nothing to say is an enemy all the same', () => {
  for (const role of ['biker', 'cat']) {
    const knockout = street();
    const silent = knockout.add(role);

    silent.state.health = 1;
    knockout.turns(OPENING_TURNS);
    hurt(knockout, silent);
    assert.equal(knockout.talk.bubble?.speaker, knockout.player, `he crows over the ${role}`);
    assert.equal(knockout.talk.bubble.word, 'ha');

    const miss = street();

    miss.add(role, 150);
    miss.turns(OPENING_TURNS);
    miss.talk.swung(miss.player.state, false);
    miss.talk.turn();
    assert.equal(miss.talk.bubble, undefined, `a miss beside the ${role} is just a miss`);
  }

  const thing = street();

  thing.add('basketball', 150);
  thing.turns(OPENING_TURNS);
  thing.talk.swung(thing.player.state, false);
  thing.talk.turn();
  assert.equal(thing.talk.bubble?.word, 'confused', 'a ball in the air is nobody');
});

test('a street can bring an enemy with words of its own', () => {
  const heckler = enemy({
    name: 'heckler',
    lines: { hurt: ['rude'] },
    poses: {
      Stand: { picture: null, anchor: 24, hurt: { near: 8, far: 24, floor: 6, ceiling: 60 } },
    },
    enters: { right: {} },
    unit: () => () => undefined,
  });

  assert.deepEqual(cast([...FAMILIES, heckler]).kinds.heckler.lines, { hurt: ['rude'] });
  assert.throws(
    () => enemy({ name: 'mute', lines: { hurt: 'rude' }, poses: {}, enters: {}, unit: () => {} }),
    /lines/,
  );
});

test('every word that can be said has a picture, and every picture is used', () => {
  const lines = [PLAYER_LINES, ...Object.values(KINDS).flatMap((kind) => kind.lines ?? [])];
  const words = new Set(lines.flatMap((said) => Object.values(said).flat()));

  assert.deepEqual([...words].sort(), [...artwork.bubbles.keys()].sort());
});

test('the cosmetic generator repeats and stays within its limit', () => {
  const first = cosmeticRandom(7);
  const second = cosmeticRandom(7);

  for (let draw = 0; draw < 1000; draw++) {
    const value = first(100);

    assert.equal(value, second(100));
    assert.ok(Number.isInteger(value) && value >= 0 && value < 100);
  }
});

/** Play a street with held buttons that change every second or so, and write down what the rules did. */
async function playStreet({ talking, streetIndex, chatterInteger = () => 0 }) {
  const random = seededRandom();
  const presses = seededRandom();
  const record = [];
  const words = [];
  let draws = 0;
  let frames = 0;
  let mask = 0;

  const host = testHost({
    randomInteger: (limit) => {
      draws++;

      return Math.floor(random() * limit);
    },
    // By default every chance comes up: the street is as talkative as its quiet times allow.
    ...(talking && { chatterInteger }),
    presentationBudget: Number.MAX_SAFE_INTEGER,
    onBoundary(boundary, game) {
      if (boundary === 'menu.ready') {
        game.keyboard.press('Enter', '\r');
        game.keyboard.release('Enter');
      }

      if (boundary === 'stage.setup') {
        Object.assign(game.session.active, { streetIndex });
        holdButtons(game, () => mask);
      }

      if (boundary !== 'stage.frame.after') {
        return false;
      }

      if (frames % 12 === 0) {
        // Mostly walking right and attacking, sometimes jumping, turning or standing.
        mask = [8, 24, 24, 16, 1, 9, 4, 20, 0, 2][Math.floor(presses() * 10)];
      }

      const { playfield, session } = game;
      const bubble = playfield.chatter?.bubble;

      if (bubble && words.at(-1)?.bubble !== bubble) {
        words.push({ frame: frames, bubble });
      }

      record.push({
        draws,
        score: session.active.score,
        lives: session.active.lives,
        units: playfield.units
          .present()
          .map(({ state }) => [state.role, state.x, state.y, state.health]),
      });

      return ++frames === 900;
    },
  });
  const game = createGame({ artwork, font, ...host });

  await assert.rejects(game.run(), StopRun);

  return { record, words };
}

test('small talk changes nothing: seeded streets play the same with it and without', async () => {
  for (const streetIndex of [0, 2, 5]) {
    const talking = await playStreet({ talking: true, streetIndex });
    const silent = await playStreet({ talking: false, streetIndex });

    assert.ok(talking.words.length > 0, `someone spoke on street ${streetIndex + 1}`);
    assert.equal(silent.words.length, 0);
    assert.deepEqual(talking.record, silent.record);

    for (let n = 1; n < talking.words.length; n++) {
      const apart = talking.words[n].frame - talking.words[n - 1].frame;

      // A new street forgets who spoke, and opens in silence.
      assert.ok(apart >= Math.min(QUIET_TURNS, OPENING_TURNS), `bubbles ${apart} turns apart`);
    }
  }
});

test('scripted play draws a few bubbles a minute: often, but not a stream', async () => {
  let spoken = 0;
  let turns = 0;

  for (const streetIndex of [0, 2, 5]) {
    const { record, words } = await playStreet({
      talking: true,
      streetIndex,
      chatterInteger: cosmeticRandom(streetIndex + 1),
    });

    spoken += words.length;
    turns += record.length;
  }

  const perMinute = spoken / ((turns * STEP_MS) / 60000);

  assert.ok(perMinute >= 4 && perMinute <= 9, `${perMinute.toFixed(1)} bubbles a minute`);
});

/** Play a real street's units in front of the small talk until somebody says something. */
function firstWords(stage, limit = 600) {
  const talk = chatter({
    units: stage.game.playfield.units,
    pictures: artwork.bubbles,
    randomInteger: () => 0,
  });
  const said = [];

  for (let turn = 0; turn < limit; turn++) {
    stage.update();
    talk.turn();

    const bubble = talk.bubble;

    if (bubble && said.at(-1)?.bubble !== bubble) {
      said.push({ bubble, line: `${bubble.speaker.state.role} ${bubble.word}` });
    }
  }

  return said.map(({ line }) => line);
}

test('on a real street the player sighs when left alone and frets over a bomb', () => {
  const alone = startCast({ cast: [] });

  assert.ok(firstWords(alone).includes('player meh'));

  const bombed = startCast({ cast: [] });

  bombed.update(OPENING_TURNS);

  const talk = chatter({
    units: bombed.game.playfield.units,
    pictures: artwork.bubbles,
    randomInteger: () => 0,
  });

  for (let turn = 0; turn < OPENING_TURNS; turn++) {
    talk.turn();
  }

  bringIn(bombed.game, 'bomb', { at: 200 });

  // The bomb is drawn once it has started to act.
  for (let turn = 0; turn < 10 && !talk.bubble; turn++) {
    bombed.update();
    talk.turn();
  }

  assert.equal(talk.bubble?.word, 'yikes');
});

for (const { preset, thing, others = [] } of [
  { preset: 'granny-from-right', thing: 'granny-purse' },
  { preset: 'granny-from-right', thing: 'granny-purse', others: ['granny-from-right'] },
  { preset: 'businessman', thing: 'brick-phone' },
  { preset: 'street-girl-from-right', thing: 'stiletto' },
]) {
  test(`on a real street a ${thing} that lands gets its thrower a laugh, ${others.length} like it standing by`, () => {
    const stage = startCast({
      cast: [...others, preset].map((name, place) => ({ preset: name, x: 250 - 20 * place })),
      talk: { artwork, chatterInteger: () => 0 },
    });
    const { chatter: talk, units } = stage.game.playfield;

    // Let the street's opening quiet pass.
    for (let turn = 0; turn < OPENING_TURNS; turn++) {
      talk.turn();
    }

    // The last to come in lets go of it, as in a move of its own.
    const thrower = units.present().at(-1);

    thrower.face('partner');
    assert.ok(
      thrower.launch({
        kind: thing,
        behavior: SpawnBehavior.Default,
        xOffset: 10,
        yOffset: 45,
        inheritFacing: true,
      }),
    );

    const health = stage.player.health;

    for (let turn = 0; turn < 40 && talk.bubble === undefined; turn++) {
      stage.update();
      talk.turn();
    }

    assert.ok(stage.player.health < health, 'it lands');
    assert.equal(talk.bubble?.speaker, thrower);
    assert.equal(talk.bubble.word, 'ha');
  });
}

// Thrown at a player who just stands there, these two seldom land.
for (const { preset, thing } of [
  { preset: 'dribbler', thing: 'basketball' },
  { preset: 'gorilla', thing: 'banana' },
]) {
  test(`a ${thing} in flight belongs to the ${preset} who threw it`, () => {
    const { units } = startCast({ cast: [{ preset }] }).game.playfield;
    const thrower = units.present().at(-1);

    assert.ok(
      thrower.launch({
        kind: thing,
        behavior: SpawnBehavior.Default,
        xOffset: 24,
        yOffset: 45,
        inheritFacing: true,
      }),
    );

    const { state } = units.present().find((unit) => unit.state.role === thing);

    assert.equal(state.standing.size, 'prop');
    assert.equal(state.partner, thrower.state);
  });
}
