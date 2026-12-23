import assert from 'node:assert/strict';
import test from 'node:test';
import { hud } from '../dist/hud/hud.js';
import { drawnBy } from './adapters/recording-surface.mjs';
import { fighter } from './adapters/shipped.mjs';

const font = {
  print() {
    throw new Error('Unexpected rasterization');
  },
};

/** A panel in play, with both bars full. */
function display(opponent = fighter('thug', 10)) {
  const panel = hud({ font });

  panel.reset();
  turn(panel, 10, opponent);

  return { panel, opponent };
}

/** One running update, in the order the stage gives them. */
function turn(panel, health, opponent) {
  panel.showTime(100, 'running');
  panel.showStamina(health, opponent);
}

/** The teeth in the air, in native pixels of a 320 by 200 screen. */
function airborne(panel) {
  return drawnBy(panel)
    .filter(({ picture }) => picture?.name.startsWith('loose-'))
    .map(({ picture, left, top }) => ({
      name: picture.name,
      x: Math.round(left * 3.2),
      y: Math.round(top * 2),
    }));
}

/** The flight of the teeth, update by update, until the last one has gone. */
function fall(panel, health, opponent) {
  const flight = [];

  for (let frame = airborne(panel); frame.length > 0; frame = airborne(panel)) {
    flight.push(frame);
    turn(panel, health, opponent);
    assert.ok(flight.length < 100, 'the teeth never leave');
  }

  return flight;
}

test('a lost tooth hops out of its gap, tumbles off the panel and is gone within a second', () => {
  const { panel, opponent } = display();

  assert.deepEqual(airborne(panel), []);
  turn(panel, 9, opponent);
  const flight = fall(panel, 9, opponent).map(([tooth, ...others]) => {
    assert.deepEqual(others, []);

    return tooth;
  });
  const gap = { x: 152 + 9 * 8, y: 12 };

  assert.ok(flight.length >= 8 && flight.length <= 12, `${flight.length} updates`);
  assert.ok(Math.abs(flight[0].x - gap.x) <= 3 && Math.abs(flight[0].y - gap.y) <= 3);
  assert.ok(Math.min(...flight.map(({ y }) => y)) < gap.y, 'it pops up first');
  assert.ok(flight.at(-1).y > 32, 'it leaves the panel');
  assert.ok(flight.every(({ name }) => name.startsWith('loose-tooth-')));
  assert.ok(new Set(flight.map(({ name }) => name)).size === 4, 'it tumbles');
});

test('every tooth of a heavy blow falls its own way, and the opponent loses fangs', () => {
  const { panel, opponent } = display();

  opponent.state.health = 7;
  turn(panel, 10, opponent);
  const teeth = airborne(panel);

  assert.equal(teeth.length, 3);
  assert.ok(teeth.every(({ name }) => name.startsWith('loose-fang-')));
  turn(panel, 10, opponent);
  turn(panel, 10, opponent);
  assert.equal(new Set(airborne(panel).map(({ x, y }) => `${x},${y}`)).size, 3);
});

test('the same hits give the same picture, however often it is drawn', () => {
  const first = display();
  const second = display();

  for (const { panel, opponent } of [first, second]) {
    turn(panel, 6, opponent);
    turn(panel, 6, opponent);
  }

  airborne(first.panel);
  assert.deepEqual(airborne(first.panel), airborne(second.panel));
  assert.equal(airborne(first.panel).length, 4);
});

test('teeth already in the air finish their fall when the bar goes or changes hands', () => {
  const { panel, opponent } = display();

  opponent.state.health = 9;
  turn(panel, 10, opponent);
  turn(panel, 10);
  assert.equal(airborne(panel).length, 1);
  turn(panel, 10, fighter('granny', 2));
  // A newcomer with fewer teeth sheds none of its own.
  assert.equal(airborne(panel).length, 1);
});

test('pausing, a new stage and a refill leave nothing hanging in the air', () => {
  const { panel, opponent } = display();

  turn(panel, 8, opponent);
  panel.showTime(100);
  assert.deepEqual(airborne(panel), []);

  turn(panel, 8, opponent);
  turn(panel, 6, opponent);
  assert.equal(airborne(panel).length, 2);
  panel.reset();
  assert.deepEqual(airborne(panel), []);

  // Stamina read while the clock waits knocks nothing out.
  panel.showStamina(10);
  panel.showStamina(5);
  assert.deepEqual(airborne(panel), []);
});
