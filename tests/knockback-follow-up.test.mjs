import assert from 'node:assert/strict';
import test from 'node:test';
import artwork from '../dist/compiled-artwork.js';
import { streetScenery } from '../dist/playfield/drawing.js';
import { simulationSteps, STEP_MS } from '../dist/timing.js';
import { Facing } from '../dist/units/facing.js';
import { step } from '../dist/units/shared/frames.js';
import { startCast } from './adapters/play-stage.mjs';
import { unitKinds, unitSpawns } from './adapters/shipped.mjs';

// A knockback is drawn trailing the rules' place and easing up to it (src/playfield/drawing.ts).
// Hits are judged on the rules' place, so a blow that lands while the trail is still visible meets a
// picture that is nearer the fist than the hurt box. This measures that gap on the first punch of
// the player's combo, in world units between the fist's last opaque column and the Thug's first.

const { sprites } = artwork;
const thugPreset = Object.keys(unitSpawns).find((key) => unitSpawns[key].role === 'thug');
const SHOVE = 40;
const SHOVE_TRAIL_UNITS = 32;

function opaqueColumns({ pixels, width }) {
  let low = Infinity;
  let high = -1;

  for (let i = 0; i < pixels.length; i++) {
    if (pixels[i] >>> 24) {
      low = Math.min(low, i % width);
      high = Math.max(high, i % width);
    }
  }

  return { low, high };
}

/** Punch a Thug that stands still, after the rules shoved it `shove` units away and `updates` turns went by. */
function punchAfterShove({ shove, updates, distance }) {
  const x = 96 + distance;
  const stage = startCast({ cast: [{ preset: thugPreset, x }], playerX: 96, streetIndex: 0 });
  const { game } = stage;
  const [player, thug] = game.playfield.units.present();
  const pose = unitKinds.thug.poses.poses.WalkLongStride;
  const scenery = streetScenery({
    camera: game.playfield.camera,
    units: game.playfield.units,
    pictures: sprites,
  });
  let timeMs = 0;

  function paint() {
    const draws = [];
    const screen = {
      view: () => screen,
      fill() {},
      draw(left, top, picture, placement) {
        draws.push({ left, picture, ...placement });
      },
    };

    scenery.draw(screen, undefined, 1, timeMs);

    return draws;
  }

  function update() {
    stage.update();
    timeMs += STEP_MS;
    paint();
  }

  thug.appearAt({ x, y: thug.state.y, facing: Facing.Left });
  thug.beginBehavior({
    *create() {
      for (;;) {
        yield thug.presentFrame(step(pose, { stop: true }));
      }
    },
  });

  for (let i = 0; i < simulationSteps(300); i++) {
    update();
  }

  let buttons = new Set();
  let contact;
  const strike = player.strike;

  game.keyboard.heldButtons = () => buttons;
  player.strike = (hit, origin) => {
    const landed = strike(hit, origin);

    if (landed && contact === undefined) {
      // The thug is drawn first, the player last.
      const [shown, fist] = paint();
      const scale = (draw) => draw.width / draw.picture.width;
      const tip = fist.left + (opaqueColumns(fist.picture).high + 1) * scale(fist);
      const body = opaqueColumns(shown.picture);
      const edge = shown.left + (shown.picture.width - 1 - body.high) * scale(shown);

      contact = { trail: shown.left - thug.sprite().left, gap: edge - tip };
    }

    return landed;
  };

  thug.state.x += shove;

  for (let i = 0; i < updates; i++) {
    update();
  }

  const health = thug.state.health;

  buttons = new Set(['attack', 'up']);

  for (let i = 0; i < simulationSteps(400); i++) {
    if (i === 3) {
      buttons = new Set();
    }

    update();
  }

  return { contact, damage: health - thug.state.health };
}

test('a punch that lands while a knockback trail is still shown meets a picture nearer than the hurt box', () => {
  const rest = punchAfterShove({ shove: 0, updates: 0, distance: SHOVE + 8 });

  assert.ok(rest.damage > 0, 'the punch hurts a thug at rest');
  assert.ok(Math.abs(rest.contact.trail) < 3, 'nothing trails at rest');
  assert.ok(rest.contact.gap < 0, 'the fist reaches into the picture of a thug at rest');

  // Punch on the first, second and third turn after the shove: the trail is 32 units wide at the start
  // and has eased to a few units by the third turn.
  const trails = [];

  for (const updates of [0, 1, 2]) {
    const { contact, damage } = punchAfterShove({ shove: SHOVE, updates, distance: 8 });

    assert.ok(damage > 0, `the punch after ${updates} turns lands`);
    // The picture is ahead of the rules' place: towards the fist, never away from it.
    assert.ok(contact.trail < 0 && contact.trail >= -SHOVE_TRAIL_UNITS, `trail ${contact.trail}`);
    assert.ok(
      Math.abs(contact.gap - (rest.contact.gap + contact.trail)) < 3,
      `the picture is ${-contact.trail} units nearer than at rest (gap ${contact.gap}, at rest ${rest.contact.gap})`,
    );
    assert.ok(contact.gap <= rest.contact.gap, 'the fist is never short of the picture');
    trails.push(contact.trail);
  }

  assert.ok(
    trails[0] <= -6 && trails[1] <= -6,
    `a trail of at least 6 units is still shown: ${trails}`,
  );
  assert.ok(trails[0] < trails[1] && trails[1] < trails[2], 'the trail eases away turn by turn');
});
