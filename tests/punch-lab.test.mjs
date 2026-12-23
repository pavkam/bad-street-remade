import test from 'node:test';
import assert from 'node:assert/strict';
import { game } from '../dist/game/game.js';
import { SHIPPED_STREETS } from '../dist/streets/shipped-streets.js';
import { punchLab } from '../dist/examples/punch-lab/street.js';
import { LOW_GRAB, moves, opponents } from '../dist/examples/punch-lab/settings.js';
import { entrance, exchange, solo, SOLO } from '../dist/examples/punch-lab/clips.js';
import { stagesWith, stops } from '../dist/examples/punch-lab/stops.js';
import { buttonOrders, idle, lowGrab } from '../dist/units/player.js';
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
  // Only the fourth direction may be left without a move, as most streets leave it.
  assert.throws(() => lab.bind('back', undefined), RangeError);
  lab.bind('upForward', undefined);
  assert.equal(lab.street.attacks.upForward, undefined);
  buttons = new Set(['attack', 'up', 'right']);
  assert.equal(orders.current(Facing.Right).action, idle);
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

test('the lab names every stage and knows all its moves', () => {
  assert.equal(stops.length, 14);
  assert.deepEqual(
    stops.map(({ stage }) => stage),
    Array.from({ length: 14 }, (_, place) => place + 1),
  );

  for (const { name, attacks } of stops) {
    for (const direction of ['up', 'forward', 'back']) {
      assert.ok(attacks[direction], `${name}, ${direction}`);
    }
  }

  for (const move of Object.keys(moves)) {
    assert.notEqual(stagesWith(move).length, 0, `${move} is on some street`);
  }

  assert.equal(stagesWith('Spin kick').length, 14);
});

/** Nobody can lay a hand on these two. */
const UNTOUCHABLE = ['Shorty', 'Invisible Shorty'];

for (const [name, unit] of Object.entries(opponents)) {
  test(`the clips show ${name} on the street and under every move`, async () => {
    const own = ({ name: picture }) => picture.startsWith(`${unit.name}/`);
    const walk = await entrance(name);

    assert.equal(walk.frames.flat().some(own), name !== 'Invisible Shorty');
    assert.ok(walk.frames.flat().every(({ picture, name: file }) => picture && file));

    const landed = [];

    for (const move of [...Object.keys(moves), LOW_GRAB]) {
      const clip = await exchange(move, name);

      assert.ok(clip.best < clip.frames.length, move);

      // He stands before the brawler from the first picture, not at the edge where he came in.
      const [near, next] = clip.frames.map((frame) => frame.find(own)?.left);

      if (near !== undefined && next !== undefined) {
        assert.ok(Math.abs(near - next) < 40, `${move}: ${near}, then ${next}`);
      }

      assert.ok(clip.frames[clip.best].some(({ name: file }) => file.startsWith('player/')));

      if (clip.landed) {
        landed.push(move);
      }
    }

    assert.equal(landed.length === 0, UNTOUCHABLE.includes(name), landed.join());
  });
}

test('the clips show the brawler alone, and the same clip is the same every time', async () => {
  for (const act of [...Object.keys(SOLO), ...Object.keys(moves), LOW_GRAB]) {
    const clip = await solo(act);

    assert.ok(
      clip.frames.flat().every(({ name }) => name.startsWith('player/')),
      act,
    );
  }

  const [one, other] = [await entrance('Thug'), await entrance('Thug')];

  assert.deepEqual(
    one.frames.map((frame) => frame.map(({ name, left, top }) => [name, left, top])),
    other.frames.map((frame) => frame.map(({ name, left, top }) => [name, left, top])),
  );
  await assert.rejects(entrance('Nobody'), RangeError);
  await assert.rejects(exchange('Slap', 'Nobody'), RangeError);
});
