import test from 'node:test';
import assert from 'node:assert/strict';
import { game } from '../dist/game/game.js';
import { SHIPPED_ROUTE, SHIPPED_STREETS } from '../dist/streets/shipped-streets.js';
import { punchLab } from '../dist/examples/punch-lab/street.js';
import { LOW_GRAB, moves, opponents } from '../dist/examples/punch-lab/settings.js';
import { entrance, exchange, solo, SOLO } from '../dist/examples/punch-lab/clips.js';
import { isOf } from '../dist/examples/punch-lab/film.js';
import { soundScenes } from '../dist/examples/punch-lab/sound-scenes.js';
import { stagesWith, stops } from '../dist/examples/punch-lab/stops.js';
import * as sounds from '../dist/sounds/index.js';
import { FAMILIES } from '../dist/units/families.js';
import { buttonOrders, idle, lowGrab } from '../dist/units/player.js';
import { Facing } from '../dist/units/facing.js';
import { UnitSize } from '../dist/units/unit-size.js';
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

test('the lab has every shipped enemy', () => {
  const enemies = FAMILIES.filter(({ kinds }) =>
    Object.values(kinds).some(
      ({ size }) => ![UnitSize.Prop, UnitSize.Bubble, UnitSize.Player].includes(size),
    ),
  );

  assert.deepEqual(new Set(Object.values(opponents)), new Set(enemies));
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
  const orders = buttonOrders({ readButtons: () => buttons }, bindings);

  for (const [name, action] of Object.entries(moves)) {
    for (const [key, directions] of Object.entries({
      up: ['up'],
      forward: ['right'],
      back: ['left'],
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
  // Up and forward is no direction of its own: he leans into a jump kick, or does nothing.
  assert.throws(() => lab.bind('upForward', 'Slap'), RangeError);
  buttons = new Set(['attack', 'up', 'right']);
  lab.bind('up', 'Slap');
  assert.equal(orders.current(Facing.Right).action, idle);
  lab.bind('up', 'Jump kick');
  assert.equal(orders.current(Facing.Right).action, moves['Jump kick']);
});

test('up and forward together does in the lab what it does on every stage', () => {
  const lab = punchLab(() => {});

  for (const [index, { attacks }] of stops.entries()) {
    lab.bind('up', attacks.up);
    assert.equal(
      lab.street.attacks.upForward,
      SHIPPED_STREETS[SHIPPED_ROUTE[index]].attacks.upForward,
      `stage ${index + 1}`,
    );
  }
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
const UNTOUCHABLE = ['Shorty', 'Bomb drop'];

for (const [name, unit] of Object.entries(opponents)) {
  test(`the clips show ${name} on the street and under every move`, async () => {
    const own = isOf(unit.name);
    const walk = await entrance(name);

    assert.equal(walk.frames.flat().some(own), true);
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

test('every sound of the game has a moment to be heard at, with the one who makes it', async () => {
  const scenes = await soundScenes();
  const names = Object.values(sounds)
    .map((sound) => ('cue' in sound ? sound.cue : sound))
    .filter((cue) => 'priority' in cue)
    .map(({ name }) => name);

  assert.equal(names.length, 50);

  for (const name of names) {
    const moments = scenes.get(name) ?? [];

    assert.notEqual(moments.length, 0, name);

    for (const { cue, who, reason, clip } of moments) {
      assert.equal(cue.name, name);
      assert.ok(who === 'Brawler' || Object.hasOwn(opponents, who), who);
      // The sound comes with the picture that the clip is cut around.
      assert.ok(
        clip.sounds.some(
          (heard) => heard.cue === cue && heard.reason === reason && heard.frame === clip.best,
        ),
        `${name}: ${reason}`,
      );
      assert.ok(clip.sounds.every(({ frame }) => frame >= 0 && frame < clip.frames.length));
    }

    const told = moments.map(({ who, reason }) => `${who}: ${reason}`);

    assert.equal(new Set(told).size, told.length, name);
  }

  const doers = (name) => scenes.get(name).map(({ who }) => who);

  assert.deepEqual(doers('slash').sort(), ['Pimp', 'Thug', 'Thug']);
  assert.deepEqual(doers('slap-hit'), ['Brawler']);
  assert.deepEqual(doers('gorilla-swing'), ['Gorilla']);
  assert.deepEqual(doers('banana-throw'), ['Gorilla']);
  assert.deepEqual(doers('karate-punch'), ['Black Belt']);
  assert.deepEqual(doers('belly-bump'), ['Bruiser']);
  assert.deepEqual(doers('ball-throw'), ['Dribbler']);
  assert.deepEqual(doers('ball-bounce'), ['Dribbler']);
  assert.deepEqual(doers('coat-flap'), ['Shorty']);
  assert.deepEqual(doers('kitty-call'), ['Cat lady']);
  assert.deepEqual(doers('player-spin'), ['Black Belt']);
  assert.deepEqual(new Set(doers('dog-paws')), new Set(['Bulldog']));
  assert.deepEqual(doers('dog-claws'), ['Bulldog']);
  assert.deepEqual(doers('dog-leap'), ['Bulldog']);
  assert.deepEqual(new Set(doers('cat-screech')), new Set(['Cat']));

  // There is somebody to pick for every fighter, and something to hear from each.
  for (const name of Object.keys(opponents)) {
    assert.ok(
      [...scenes.values()].flat().some(({ who }) => who === name),
      name,
    );
  }

  // Her words stand on the street, all of them, from the first moment.
  const [call] = scenes.get('kitty-call');
  const words = call.clip.frames.flat().filter(({ name }) => name === 'cat-lady/bubble-here-kitty');

  assert.notEqual(words.length, 0);
  assert.ok(words.every(({ left, width }) => left >= 0 && left + width <= 320));
  assert.deepEqual(doers('purse-throw'), ['Granny']);
  // One sound for several moves: each moment has a name of its own, and a short one.
  assert.deepEqual(
    scenes
      .get('dog-paws')
      .map(({ reason }) => reason)
      .sort(),
    ['landing paws', 'trotting paws'],
  );
  assert.ok(scenes.get('slam').every(({ reason }) => reason.endsWith(' slam')));
  // A held sound is shown until he lets go of it.
  const [{ clip }] = scenes.get('fight-cloud');

  assert.ok(clip.sounds.some(({ cue, ends }) => ends && cue.name === 'fight-cloud'));
});

test('the cat lady reaches her cat from either side, with all her words on the street', async () => {
  for (const side of ['left', 'right']) {
    const { lab, field } = await open();
    const turn = () => field.playTurn(async () => 'continue');

    lab.spawn('Cat', 'right');
    await turn();
    lab.spawn('Cat lady', side);
    const words = [];

    for (let count = 0; count < 120; count++) {
      await turn();
      words.push(
        ...field.units
          .present()
          .filter(({ state }) => state.role === 'here-kitty-bubble')
          .map((bubble) => bubble.sprite()?.left)
          .filter((left) => left !== undefined),
      );
    }

    assert.notEqual(words.length, 0, side);
    // The words are 52 units wide and the street shows 320.
    assert.ok(
      words.every((left) => left >= 0 && left + 52 <= 320),
      `${side}: ${words}`,
    );
  }
});
