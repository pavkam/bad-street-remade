import test from 'node:test';
import assert from 'node:assert/strict';
import { game } from '../dist/game/game.js';
import { SHIPPED_STREETS } from '../dist/streets/shipped-streets.js';
import { punchLab } from '../dist/examples/punch-lab/street.js';
import { moves, opponents } from '../dist/examples/punch-lab/settings.js';
import { buttonOrders, lowGrab } from '../dist/units/player.js';
import { Facing } from '../dist/units/facing.js';
import { PREFILL_COLUMNS } from '../dist/geometry.js';
import { testHost } from '../dist/testing/test-host.js';
import { STAND_IN_DISPLAY } from './adapters/stand-in-artwork.mjs';

async function open() {
  const messages = [];
  const lab = punchLab((message) => messages.push(message));
  const session = game({ ...testHost(), ...STAND_IN_DISPLAY, streets: [lab.street] });

  session.startSession(session.newGame());
  const field = session.loadStreet();

  field.open();

  for (let step = 0; step < PREFILL_COLUMNS; step++) {
    assert.ok(field.entering);
    await field.step();
  }

  assert.ok(!field.entering);

  return { lab, field, session, messages };
}

test('an empty lab stays on one screen while the player walks and the stage remains live', async () => {
  const { field, lab, session } = await open();

  assert.equal(lab.street.columns, PREFILL_COLUMNS);
  assert.ok(!SHIPPED_STREETS.includes(lab.street));
  const start = field.units.player.x;

  session.keyboard.press('ArrowRight');

  for (let i = 0; i < 180; i++) {
    await field.playTurn(async () => 'continue');
    assert.equal(field.camera.worldColumn, PREFILL_COLUMNS);
    assert.equal(field.cleared, false);
    assert.ok(!field.scrolling);
  }

  assert.notEqual(field.units.player.x, start);
  assert.equal(field.units.countEnemies(), 0);
});

for (const [name, unit] of Object.entries(opponents)) {
  for (const [side, entry] of Object.entries(unit.entries)) {
    test(`lab admits ${name} from the ${side} through the unit's own preset`, async () => {
      const { field, lab, messages } = await open();

      lab.spawn(name, side);
      assert.equal(field.units.countEnemies(), 0);
      await field.playTurn(async () => 'continue');
      assert.ok(field.units.hasAnyOf(entry));
      assert.equal(field.units.countEnemies(), 1);
      assert.match(messages.at(-1), /entered/);
      assert.equal(field.cleared, false);
    });
  }
}

test('a full ring holds one request until space opens and cancels a stale request on exit', async () => {
  const { field, lab, messages } = await open();
  const turn = () => field.playTurn(async () => 'continue');

  lab.spawn('Thug', 'left');
  await turn();
  lab.spawn('Thug', 'right');
  await turn();
  lab.spawn('Granny', 'right');
  await turn();
  assert.equal(field.encounter.status, 'waiting');
  lab.spawn('Gorilla', 'right');
  assert.match(messages.at(-1), /Granny is still waiting/);
  const thug = field.units.present().find((unit) => unit.state.role === 'thug');

  field.units.leave(thug.state);
  await turn();
  assert.ok(field.units.hasAnyOf(opponents.Granny.entries.right));
  assert.equal(field.units.countEnemies(), 2);
  lab.spawn('Gorilla', 'right');
  await turn();
  field.dispose();
  lab.spawn('Biker', 'left');
  assert.match(messages.at(-1), /Biker queued/);
});

test('every configured move can be swapped live, with facing, fixed low grabs and independent sessions', () => {
  const lab = punchLab(() => {});
  const other = punchLab(() => {});
  const bindings = lab.street.attacks;
  let buttons;
  const orders = buttonOrders({ heldByPlayer: true, readButtons: () => buttons }, bindings);

  for (const [name, action] of Object.entries(moves)) {
    for (const [key, directions] of Object.entries({
      up: ['up'],
      forward: ['right'],
      back: ['left'],
      upForward: ['up', 'right'],
    })) {
      lab.bind(key, name);
      buttons = new Set(['attack', ...directions]);
      assert.equal(orders.current(Facing.Right).action, action);
    }

    buttons = new Set(['attack', 'left']);
    assert.equal(orders.current(Facing.Left).action, action);
    buttons = new Set(['attack', 'down']);
    assert.equal(orders.current(Facing.Left).action, lowGrab);
  }

  assert.equal(other.street.attacks.up, moves['Punch combo']);
  assert.equal(SHIPPED_STREETS[0].attacks.up, moves['Punch combo']);
  assert.throws(() => lab.spawn('Unknown', 'right'), RangeError);
  assert.throws(() => lab.spawn('Biker', 'right'), RangeError);
  assert.throws(() => lab.bind('down', 'Piledriver'), RangeError);
  assert.throws(() => lab.bind('back', 'Unknown'), RangeError);
});

test('the live player performs a reassigned spin kick on Up and Enter', async () => {
  const { field, lab, session } = await open();

  lab.bind('up', 'Spin kick');
  session.keyboard.press('ArrowUp');
  session.keyboard.press('Enter');
  const seen = new Set();

  for (let turn = 0; turn < 16; turn++) {
    await field.playTurn(async () => 'continue');
    seen.add(field.units.player.shownPose?.image);
  }

  assert.ok(seen.has('player/spin-kick-windup'));
  assert.ok(seen.has('player/spin-kick-leg-extended'));
});
