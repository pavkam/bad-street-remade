import assert from 'node:assert/strict';
import test from 'node:test';
import { checkFamilies } from '../dist/units/family-checks.js';
import { FAMILIES } from '../dist/units/families.js';
import { CombatantActor } from '../dist/units/enemies/fighter.js';
import { enemy } from '../dist/units/enemy.js';
import { readPictureFolder } from '../tools/build/picture-folder.mjs';

// A fighter answers blows with the shared reactions, which show parts of its own sheet: a sheet that
// lacks one is refused when the game is built, naming the parts, not at the first blow (#1280).
test('a fighter without the poses of the shared reactions is refused when the game is built', async () => {
  const pictures = await readPictureFolder('examples/stomper/pictures');
  const unready = enemy({
    name: 'stomper',
    poses: { Stand: {}, Walk: {}, Stomp: {}, Hurt: {}, Down: {} },
    enters: { right: { health: 2 } },
    actor: () => class extends CombatantActor {},
  });

  assert.throws(
    () => checkFamilies([...FAMILIES, unready.family(pictures)]),
    /Kind stomper is a fighter, whose shared reactions show the stance, walkSecond, walkThird, recoil, grounded, reel poses of its sheet/,
  );
});
