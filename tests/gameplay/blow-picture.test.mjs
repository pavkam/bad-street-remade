import assert from 'node:assert/strict';
import test from 'node:test';
import artwork from '../../dist/compiled-artwork.js';
import { STEP_MS } from '../../dist/timing.js';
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

    const [last] = pictures().slice(-1);

    await fight.turn(buttons);
    const shown = pictures();
    const bodyOn = (sprites) => sprites.find((sprite) => sprite.name?.startsWith(`${state.role}/`));
    const drawings = struck.animation?.frames.map((frame) => frame.image) ?? [struck.image];

    // The picture that completes the turn already shows what he does after that.
    for (const sprites of shown.slice(0, REFRESHES)) {
      assert.ok(
        drawings.includes(bodyOn(sprites).name),
        `${bodyOn(sprites).name} instead of ${struck.image}`,
      );
    }

    // The struck drawing starts where the body was, give or take the shape of the two drawings.
    const places = [last, ...shown.slice(0, REFRESHES)].map((sprites) => bodyOn(sprites).left);

    for (let i = 1; i < places.length; i++) {
      const moved = Math.abs(places[i] - places[i - 1]);

      assert.ok(moved <= LARGEST_STEP, `the body jumps by ${moved} units`);
    }
  });
}
