import assert from 'node:assert/strict';
import test from 'node:test';
import { hud } from '../dist/hud/hud.js';
import { cast } from '../dist/playfield/cast.js';
import { enemy } from '../dist/units/declaration.js';
import { FAMILIES } from '../dist/units/families.js';
import { UnitSize } from '../dist/units/unit-size.js';
import { fighter, unitKinds } from './adapters/shipped.mjs';
import { drawnBy } from './adapters/recording-surface.mjs';

const font = {
  print() {
    throw new Error('Unexpected rasterization');
  },
};

function display() {
  const panel = hud({ font });

  panel.reset();

  return panel;
}

/** The name of the portrait at the right end of the panel. */
function face(panel) {
  return drawnBy(panel).find(({ picture, left }) => picture && left === 91.25).picture.name;
}

/** The portraits of the next updates of play. */
function idle(panel, updates = 72) {
  return Array.from({ length: updates }, () => {
    panel.showTime(100, 'running');

    return face(panel);
  });
}

test('every shipped enemy has its own portrait at rest, in its gag and dazed', () => {
  // A fighting unit is one with a pose in the shipped families that is bigger than a prop.
  const shipped = FAMILIES.flatMap((family) => Object.entries(family.kinds))
    .filter(
      ([name, { size }]) => name !== 'player' && ![UnitSize.Prop, UnitSize.Bubble].includes(size),
    )
    .map(([name]) => name);

  for (const role of shipped) {
    assert.ok(unitKinds[role].portrait, `${role} has a portrait`);
  }

  // The bomb drop has Shorty's.
  for (const role of shipped.filter((name) => name !== 'bomb-drop')) {
    const panel = display();
    const foe = fighter(role);
    const idlePose = role === 'bulldog' ? 'pant' : 'idle';

    panel.showStamina(10, foe);
    assert.equal(face(panel), `${role}-grin`);
    const frames = idle(panel);

    assert.deepEqual([...new Set(frames)].sort(), [`${role}-grin`, `${role}-${idlePose}`].sort());

    if (role !== 'bulldog') {
      // Mostly at rest: the gag is an occasional beat, not a flicker.
      assert.ok(frames.filter((name) => name.endsWith('-idle')).length <= frames.length / 3, role);
    }

    foe.state.health = 4;
    panel.showStamina(10, foe);
    assert.equal(face(panel), `${role}-ouch`);
  }
});

test('the portrait follows the opponent and a newcomer arrives fresh', () => {
  const panel = display();
  const thug = fighter('thug');

  assert.equal(face(panel), 'bulldog-grin');
  panel.showStamina(10, thug);
  panel.showTime(100, 'running');
  thug.state.health = 4;
  panel.showStamina(10, thug);
  assert.equal(face(panel), 'thug-ouch');

  // Fewer teeth on a different fighter is no hit.
  panel.showStamina(10, fighter('granny', 2));
  assert.equal(face(panel), 'granny-grin');

  // Without an opponent the house mascot returns.
  panel.showStamina(10);
  assert.equal(face(panel), 'bulldog-grin');
});

test("a bomb drop still shows Shorty's hat", () => {
  const panel = display();

  panel.showStamina(10, fighter('bomb-drop'));
  assert.equal(face(panel), 'shorty-grin');
});

test('strangers without a portrait get the mascot', () => {
  const panel = display();

  for (const role of ['thrown-purse', 'constructor', 'stomper', undefined]) {
    panel.showStamina(10, fighter('gorilla'));
    panel.showStamina(10, fighter(role));
    assert.equal(face(panel), 'bulldog-grin', String(role));
  }
});

test('an enemy of a street’s own brings its face with it', () => {
  const face28 = (name) => ({ ...unitKinds.thug.portrait.rest, name });
  const portrait = { rest: face28('calm'), idle: face28('winks'), dazed: face28('stars') };
  const stranger = enemy({
    name: 'stranger',
    portrait,
    poses: {
      Stand: { picture: null, anchor: 24, hurt: { near: 8, far: 24, floor: 6, ceiling: 60 } },
    },
    enters: { right: {} },
    unit: () => () => undefined,
  });
  const panel = display();
  const foe = {
    state: { role: 'stranger', health: 5 },
    definition: cast([...FAMILIES, stranger]).kinds.stranger,
  };

  panel.showStamina(10, foe);
  assert.equal(face(panel), 'calm');
  assert.ok(idle(panel).includes('winks'));
  foe.state.health = 4;
  panel.showStamina(10, foe);
  assert.equal(face(panel), 'stars');
});

test('a departing fighter keeps the portrait while the bar still shows it', () => {
  const panel = display();
  const biker = fighter('biker');

  panel.showStamina(10, biker);
  biker.state.role = undefined;
  panel.showStamina(10, biker);
  assert.equal(face(panel), 'biker-grin');

  panel.reset();
  assert.equal(face(panel), 'bulldog-grin');
});
