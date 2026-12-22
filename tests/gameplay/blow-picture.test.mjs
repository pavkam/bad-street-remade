import assert from 'node:assert/strict';
import test from 'node:test';
import artwork from '../../dist/compiled-artwork.js';
import { simulationSteps, STEP_MS } from '../../dist/timing.js';
import { Facing } from '../../dist/units/facing.js';
import { Impact } from '../../dist/units/impact.js';
import { step } from '../../dist/units/shared/frames.js';
import { UnitSignal } from '../../dist/units/signal.js';
import { liveFight } from '../adapters/live-fight.mjs';
import { unitKinds } from '../adapters/shipped.mjs';

/** A display that refreshes this many times while a turn waits for its deadline. */
const REFRESHES = 3;

/** The farthest a body may move from one picture to the next as a blow takes hold of it. */
const LARGEST_STEP = 16;

const nameOf = new Map([...artwork.sprites].map(([name, picture]) => [picture, name]));

/** Collects the pictures the page would show, as the sprites on them. Reading them starts a new collection. */
function onDisplay({ game, field }) {
  const { clock } = game;
  const wait = clock.waitUntil.bind(clock);
  let pictures = [];

  clock.waitUntil = (deadline, refresh) => {
    for (let i = 0; refresh && i < REFRESHES; i++) {
      refresh(deadline - STEP_MS * (1 - i / REFRESHES));
    }

    return wait(deadline);
  };

  game.drawFrame = (_target, outgoing, progress) => {
    const sprites = [];
    const screen = {
      view: () => screen,
      fill() {},
      draw: (left, top, picture, { width, height }) =>
        sprites.push({
          left,
          middle: left + width / 2,
          foot: top + height,
          name: nameOf.get(picture),
        }),
    };

    field.draw(screen, outgoing, progress);
    pictures.push(sprites);

    return game.screen;
  };

  return () => {
    const shown = pictures;

    pictures = [];

    return shown;
  };
}

/** What the page shows of one body, picture by picture, in the turn after it has taken up a blow. */
async function shownStruck(fight, state, pictures, buttons) {
  const struck = state.shownPose;
  const bodyOn = (sprites) => sprites.find((sprite) => sprite.name?.startsWith(`${state.role}/`));
  const [last] = pictures().slice(-1);

  await fight.turn(buttons);

  // The picture that completes the turn already shows what he does after that.
  const shown = pictures().slice(0, REFRESHES).map(bodyOn);
  const drawings = struck.animation?.frames.map((frame) => frame.image) ?? [struck.image];

  for (const { name } of shown) {
    assert.ok(drawings.includes(name), `${name} instead of ${struck.image}`);
  }

  // The struck drawing starts where the body was, give or take the shape of the two drawings.
  const places = [bodyOn(last), ...shown].map((sprite) => sprite.left);

  for (let i = 1; i < places.length; i++) {
    const moved = Math.abs(places[i] - places[i - 1]);

    assert.ok(moved <= LARGEST_STEP, `the body jumps by ${moved} units`);
  }
}

function* stand(thug) {
  for (;;) {
    yield thug.presentFrame(step(unitKinds.thug.poses.poses.WalkFeetTogether, { stop: true }));
  }
}

function* thrust(thug) {
  yield* thug.upperThrust();
  yield* stand(thug);
}

for (const { name, streetIndex = 0, buttons = [], distance = 52, move = stand } of [
  { name: 'a punch', buttons: ['up', 'attack'] },
  { name: 'a spinning kick', buttons: ['left', 'attack'] },
  { name: 'a two-handed punch', streetIndex: 3, buttons: ['right', 'attack'] },
  { name: 'a thrust of the knife', distance: 48, move: thrust },
]) {
  test(`${name} is seen on the victim in the turn it costs him stamina`, async () => {
    const fight = await liveFight({
      streetIndex,
      playerX: 160,
      facing: Facing.Right,
      cast: [{ preset: 'thug-from-right', x: 160 + distance, facing: Facing.Left, move }],
    });
    const pictures = onDisplay(fight);
    const { state } = move === thrust ? fight.player : fight.others[0];
    let landed = false;

    for (let turn = 0; turn < 30 && !landed; turn++) {
      landed = (await fight.turn(buttons)).some((strike) => strike.landed);
    }

    assert.ok(landed, 'the blow lands');

    const { health, shownPose: untouched } = state;

    // He takes the blow up in the next turn, and what follows on the screen shows him struck.
    pictures();
    await fight.turn(buttons);
    const struck = state.shownPose;

    assert.ok(state.health < health, 'the tooth is out');
    assert.notEqual(struck.image, untouched.image);

    await shownStruck(fight, state, pictures, buttons);
  });
}

test("the blast of Shorty's bomb is seen on the player in the turn it costs him his teeth", async () => {
  const fight = await liveFight({
    playerX: 100,
    facing: Facing.Right,
    cast: [{ preset: 'shorty', x: 260, facing: Facing.Left }],
  });
  const pictures = onDisplay(fight);
  const { state } = fight.player;
  const { health } = state;

  for (let turn = 0; turn < simulationSteps(9000) && state.health === health; turn++) {
    pictures();
    await fight.turn();
  }

  assert.ok(state.health < health, 'the bomb goes off');
  await shownStruck(fight, state, pictures, []);
});

/** Within this many turns of the blow he is down, while he is still seen to reel. */
const FALL_TURNS = 4;

/** He jumps, and at the top `strike` meets him. Gives back how he is drawn, picture by picture, from there on. */
async function drawnFromTheTop(kind, strike) {
  const fight = await liveFight({
    streetIndex: 4,
    playerX: 160,
    facing: Facing.Right,
    cast: [
      {
        preset: kind,
        x: 300,
        facing: Facing.Left,
        *move(unit) {
          for (;;) {
            yield unit.presentFrame({
              ...step(unit.definition.poses.reactions.stance),
              stop: true,
            });
          }
        },
      },
    ],
  });
  const pictures = onDisplay(fight);
  const { state } = fight.player;
  const drawn = () =>
    pictures().map((sprites) => sprites.find(({ name }) => name?.startsWith('player/')));
  const standing = state.y;
  let before;

  // The first turns only take the order.
  do {
    before = state.y;
    await fight.turn(['up']);
  } while (state.y < before || state.y === standing);

  strike(fight.player, fight.others[0]);
  drawn();

  const seen = [];

  for (let turn = 0; turn < 12; turn++) {
    await fight.turn();
    seen.push(...drawn());
  }

  return seen;
}

const feetFromTheTop = async (kind, strike) =>
  (await drawnFromTheTop(kind, strike)).map(({ foot }) => foot);

/** The drawings of one who lies on the street. */
const LYING = /\/knockdown-/;

/** He lies only on the street, and comes there from the drawing before with no more than a step of his fall. */
function assertLiesOnTheStreet(drawn) {
  const first = drawn.findIndex(({ name }) => LYING.test(name));
  const street = drawn.at(-1).foot;

  assert.ok(first > 0, 'he is seen to lie in the end');

  for (const { name, foot } of drawn.filter((sprite) => LYING.test(sprite.name))) {
    assert.ok(Math.abs(foot - street) <= 2, `${name} is ${street - foot} units above the street`);
  }

  const [reeling, lying] = [drawn[first - 1], drawn[first]];

  const down = lying.foot - reeling.foot;

  assert.ok(down >= -2 && down <= LARGEST_STEP, `he moves ${down} units down as he lies down`);
  assert.ok(
    Math.abs(lying.middle - reeling.middle) <= LARGEST_STEP,
    `he moves ${lying.middle - reeling.middle} units sideways as he lies down`,
  );
}

/** The farthest the feet come down from one picture to the next. */
const fastestFall = (feet) =>
  Math.max(...feet.slice(1).map((foot, picture) => foot - feet[picture]));

const blowOf = (kind, impact) => (player, enemy) =>
  player.receiveHit(
    enemy,
    Object.values(unitKinds[kind].hits).find((hit) => hit.impact === impact),
  );

for (const { name, kind, strike, flung = false } of [
  { name: 'a knife', kind: 'thug-from-right', strike: blowOf('thug', Impact.Combination) },
  { name: 'a rolling kick', kind: 'black-belt', strike: blowOf('black-belt', Impact.Lift) },
  { name: 'a motorbike', kind: 'thug-from-right', strike: blowOf('biker', Impact.Knockdown) },
  // These fling him up again from the ground.
  { name: 'a belly', kind: 'bruiser', strike: blowOf('bruiser', Impact.Linked), flung: true },
  {
    name: 'a blast',
    kind: 'thug-from-right',
    strike: (player, sender) => player.receiveSignal(sender, UnitSignal.Blast),
    flung: true,
  },
]) {
  test(`a player whom ${name} strikes in the air is seen to fall no faster than he lands by himself`, async () => {
    const own = await feetFromTheTop(kind, () => {});
    const struck = await feetFromTheTop(kind, strike);
    const street = own.at(-1);

    assert.ok(street - struck[0] > 40, `he is struck ${street - struck[0]} units up`);
    assert.ok(
      fastestFall(struck) <= fastestFall(own),
      `he falls ${fastestFall(struck)} units in a picture, and lands at ${fastestFall(own)}`,
    );

    if (!flung) {
      // The blow is taken up in the turn after it lands.
      const down = struck.slice((REFRESHES + 1) * (FALL_TURNS + 2));

      assert.ok(
        down.every((foot) => Math.abs(foot - street) <= 2),
        `he is not down yet: ${struck.map(Math.round).join(' ')}`,
      );
    }
  });
}

/** A bulldog leaps at the player, and at the top `impact` meets him. Gives back his drawn feet and the street's row. */
async function dogFromTheTop(impact, answer) {
  const fight = await liveFight({
    playerX: 160,
    facing: Facing.Right,
    cast: [{ preset: 'bulldog', x: 230, facing: Facing.Left, move: (dog) => dog.nearAttack() }],
  });
  const pictures = onDisplay(fight);
  const [dog] = fight.others;
  const { state } = dog;
  const drawn = [];
  const feet = () => {
    const shown = pictures().map((sprites) =>
      sprites.find(({ name }) => name?.startsWith('bulldog/')),
    );

    drawn.push(...shown);

    return shown.map((sprite) => sprite?.foot);
  };

  const standing = state.y;
  let before;

  fight.player.acceptsHit = () => false;

  // Up to where he no longer rises.
  do {
    before = state.y;
    await fight.turn();
  } while (state.y < before || state.y === standing);

  const blow = Object.values(unitKinds.player.hits).find((hit) => hit.impact === impact);
  const top = feet().at(-1);

  if (answer) {
    dog.answerToImpact = () => dog.reaction(() => answer(dog), 'impact:Test');
  }

  dog.receiveHit(fight.player, blow);

  // The blow is taken up in the turn after it lands, and seen in the one after that.
  await fight.turn();
  await fight.turn();
  feet();

  const turns = [];

  for (let turn = 0; turn < 8; turn++) {
    await fight.turn();
    turns.push(feet().at(-1));
  }

  return { top, turns, street: turns.at(-1), drawn };
}

for (const [name, impact] of [
  ['the punches', Impact.Stagger],
  ['the long punch', Impact.Forward],
  ['a spinning kick', Impact.Upper],
  ['a low blow', Impact.Low],
  ['a flying kick', Impact.Light],
]) {
  test(`a bulldog struck in his leap by ${name} is seen to fall to the street`, async () => {
    const { top, turns, street } = await dogFromTheTop(impact);
    const height = street - top;
    const seen = `from ${top}: ${turns.map(Math.round).join(' ')}`;

    assert.ok(height > 20, `he is struck ${height} units up`);
    assert.ok(turns[0] - top < height / 2, `he is put down at once, ${seen}`);
    assert.ok(
      turns.slice(FALL_TURNS - 1).every((foot) => Math.abs(foot - street) <= 2),
      `he hangs in the air, ${seen}`,
    );
  });
}

test('a bulldog caught in his leap for a headbutt is in the hands at once', async () => {
  const { top, turns, street } = await dogFromTheTop(Impact.Linked);

  assert.ok(street - top > 20, `he is caught ${street - top} units up`);
  assert.ok(Math.abs(turns[0] - street) <= 2, `he is still ${street - turns[0]} units up`);
});

for (const [name, health] of [
  ['a motorbike', 10],
  ['a motorbike that kills him', 1],
]) {
  test(`a player struck in the air by ${name} lies only once he is on the street`, async () => {
    const drawn = await drawnFromTheTop('thug-from-right', (player, enemy) => {
      player.state.health = health;
      blowOf('biker', Impact.Knockdown)(player, enemy);
    });

    assertLiesOnTheStreet(drawn);
  });
}

test('a player killed in the air by a knife lies only once he is on the street', async () => {
  const drawn = await drawnFromTheTop('thug-from-right', (player, enemy) => {
    player.state.health = 1;
    blowOf('thug', Impact.Combination)(player, enemy);
  });

  assertLiesOnTheStreet(drawn);
});

test('an enemy whom a blow lays down in the air lies only once he is on the street', async () => {
  const { top, street, drawn } = await dogFromTheTop(Impact.Stagger, function* (dog) {
    yield dog.presentFrame(step('grounded', { ground: true }));
    yield dog.presentFrame(step('grounded', { milliseconds: 1000 }));
  });

  assert.ok(street - top > 20, `he is struck ${street - top} units up`);
  assertLiesOnTheStreet(drawn.filter(Boolean));
});
