import assert from 'node:assert/strict';
import test from 'node:test';
import artwork from '../../dist/compiled-artwork.js';
import { simulationSteps, STEP_MS } from '../../dist/timing.js';
import { Facing } from '../../dist/units/facing.js';
import { step } from '../../dist/units/shared/frames.js';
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
      draw: (left, _top, picture) => sprites.push({ left, name: nameOf.get(picture) }),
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
