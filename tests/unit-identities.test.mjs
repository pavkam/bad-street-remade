import assert from 'node:assert/strict';
import test from 'node:test';
import { game as createGame } from '../dist/game/game.js';
import { groundRowOf, standingOf, UnitSize } from '../dist/units/unit-size.js';
import { FLOOR_ROW, OVERHEAD_HEIGHT, STREET_ROW, StreetColumnUnits } from '../dist/geometry.js';
import { UnitKind } from './adapters/unit-kinds.mjs';
import { unitSpawns } from './adapters/shipped.mjs';
import { bringIn, standIn } from './adapters/street-units.mjs';
import { existsSync } from 'node:fs';
import { FAMILIES, spriteFiles } from '../dist/units/families.js';
import { shippedArtwork } from '../tools/build/shipped-artwork.mjs';

test('each shipped unit has one definition in the file bearing its name, a bubble in its speaker’s', async () => {
  for (const family of FAMILIES) {
    const { name, kinds } = family;
    const speakers = FAMILIES.filter(({ companions }) => companions.includes(family));
    const isBubble = kinds[name].size === UnitSize.Bubble;

    if (isBubble) {
      assert.equal(speakers.length, 1, `${name} has one speaker`);
    }

    const home = isBubble ? speakers[0].name : name;
    const files = ['', 'enemies/', 'projectiles/', 'props/']
      .map((folder) => new URL(`../dist/units/${folder}${home}.js`, import.meta.url))
      .filter((path) => existsSync(path));

    assert.deepEqual(Object.keys(kinds), [name]);
    assert.equal(files.length, 1, name);
    const module = await import(files[0].href);

    assert.ok(Object.values(module).includes(family), name);
  }
});

test('each kind creates independent plain objects with one shared definition', () => {
  const game = createGame();

  assert.deepEqual(Object.keys(game.cast.kinds).sort(), Object.values(UnitKind).sort());

  for (const kind of Object.values(UnitKind)) {
    const first = standIn(game, undefined, kind);
    const second = standIn(game, undefined, kind);

    assert.equal(Object.getPrototypeOf(first), Object.prototype);
    assert.equal(first.definition, game.cast.kinds[kind]);
    assert.equal(first.definition, second.definition);
    assert.notEqual(first.state, second.state);
    assert.notEqual(first.script, second.script);
    const { takePartner } = first;

    takePartner(second.state);
    assert.equal(first.state.partner, second.state);
  }

  assert.equal(game.cast.kinds[UnitKind.Shorty].unit, game.cast.kinds[UnitKind.BombDrop].unit);
});

test('every spawn enters as its spawn says: its role, health, place and facing', () => {
  for (const [name, spawn] of Object.entries(unitSpawns)) {
    const game = createGame();

    const unit = bringIn(game, name).state;

    assert.equal(unit.role, spawn.role, name);
    assert.equal(unit.health, spawn.health, name);

    if (spawn.entry !== undefined) {
      assert.equal(unit.x, spawn.entry.x, name);
      assert.equal(unit.facing, spawn.entry.facing, name);
    }
  }
});

test('the artwork build accepts a shared picture and rejects missing and dangling pose images', async () => {
  await shippedArtwork('.', spriteFiles);
  await assert.rejects(shippedArtwork('.', spriteFiles.slice(1)), /No pose names this picture/);
  const unknown = [...spriteFiles];

  unknown[0] = 'player/missing-pose';
  await assert.rejects(shippedArtwork('.', unknown), /No pose names this picture/);
});

test('ground rows follow the current size and reject invalid standings', () => {
  assert.equal(groundRowOf(standingOf(UnitSize.Player)), FLOOR_ROW);
  assert.equal(groundRowOf(standingOf(UnitSize.Tall)), STREET_ROW);
  assert.equal(groundRowOf(standingOf(UnitSize.Bubble)), STREET_ROW - OVERHEAD_HEIGHT);
  assert.throws(() => standingOf('unknown'), RangeError);
  assert.throws(() => standingOf(UnitSize.Tall, 2), RangeError);
  assert.throws(() => groundRowOf(undefined), TypeError);
});

test('each player remembers its own floor adjustment until the displayed pose changes', () => {
  const game = createGame();
  const first = bringIn(game, 'player');
  const { WalkRearFootRaised, WalkHeelFirst } = first.definition.poses.poses;

  Object.assign(first.state, { shownPose: WalkRearFootRaised, onFloorRow: true, y: FLOOR_ROW });
  const { sprite } = first;
  const top = sprite().top;

  first.state.onFloorRow = false;
  assert.equal(sprite().top, top);
  game.playfield.units.leave(first.state);
  const second = bringIn(game, 'player');

  Object.assign(second.state, { shownPose: WalkRearFootRaised, onFloorRow: false, y: FLOOR_ROW });
  assert.equal(second.sprite().top, top + StreetColumnUnits);
  second.state.onFloorRow = true;
  second.state.shownPose = WalkHeelFirst;
  second.sprite();
  second.state.shownPose = WalkRearFootRaised;
  assert.equal(second.sprite().top, top);
});
