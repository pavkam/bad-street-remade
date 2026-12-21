// A fight on the real turn loop, with the drawings the page would show. The street's script is silent and the
// camera stays where it is, so distances are the caller's. A strike is resolved against the drawings of its turn.
import { game as createGame } from '../../dist/game/game.js';
import { testHost } from '../../dist/testing/test-host.js';
import { headingOf } from '../../dist/units/facing.js';
import { artUnits } from '../../dist/geometry.js';
import { SHIPPED_STREETS } from '../../dist/streets/shipped-streets.js';
import { font } from './node-font.mjs';
import { loadRuntimeArtwork } from './artwork.mjs';

const artwork = loadRuntimeArtwork();

/** Stand the player and a cast on a street. `turn(buttons)` plays one turn and gives back the strikes made in it. */
export async function liveFight({
  streetIndex = 0,
  playerX,
  facing,
  cast = [],
  randomInteger = () => 0,
}) {
  const host = testHost({ randomInteger, presentationBudget: Number.MAX_SAFE_INTEGER });
  const game = createGame({ artwork, font, ...host });
  const held = new Set();

  game.keyboard.heldButtons = () => held;
  game.startSession(game.newGame(streetIndex));
  game.session.active.hold();
  game.session.startClock(SHIPPED_STREETS[streetIndex].secondsFrom(0));

  const field = game.loadStreet();

  // Nobody comes in but the player and the cast.
  field.encounter.advance = () => {};

  field.units.clear();
  field.spawn(game.cast.spawns.player);
  field.camera.atRest();
  field.open();

  while (field.entering) {
    await field.step();
  }

  field.camera.phaseUnits = 0;
  field.camera.followPlayer = () => {
    field.camera.stepUnits = 0;
  };

  const player = field.units.unitOf(field.units.player);

  place(player, playerX, facing);

  const others = cast.map(({ preset, x, facing: bearing, move, behavior }) => {
    if (field.spawn(game.cast.spawns[preset], behavior) !== 'spawned') {
      throw new Error(`no room for ${preset}`);
    }

    const unit = field.units.present().at(-1);

    place(unit, x, bearing);

    if (move) {
      unit.beginBehavior({ create: () => move(unit) });
    }

    return unit;
  });

  let strikes = [];

  for (const unit of [player, ...others]) {
    const strike = unit.strike;

    unit.strike = (hit, origin) => {
      const landed = strike.call(unit, hit, origin);

      strikes.push({
        hit,
        landed,
        unit,
        by: drawnRows(unit),
        player: drawnRows(player),
        others: others.map(drawnRows),
      });

      return landed;
    };
  }

  return {
    game,
    field,
    player,
    others,
    async turn(buttons = []) {
      held.clear();
      buttons.forEach((button) => held.add(button));
      strikes = [];
      await field.playTurn(async () => 'continue');

      return strikes;
    },
  };
}

function place(unit, x, facing) {
  unit.appearAt({ x, y: unit.state.y, facing });
  unit.state.direction = headingOf(facing);
}

/** The left and right edge of a unit's picture on every row it is drawn on, in world units. */
export function drawnRows(unit) {
  const sprite = unit.sprite();
  const rows = new Map();

  if (!sprite) {
    return rows;
  }

  const picture = artwork.sprites.get(sprite.image);
  const width = artUnits(picture.width, sprite.artScale);
  const height = artUnits(picture.height, sprite.verticalScale);

  for (let y = 0; y < picture.height; y++) {
    const columns = [];

    for (let x = 0; x < picture.width; x++) {
      if (picture.pixels[y * picture.width + x] !== 0) {
        columns.push(sprite.mirrored ? picture.width - 1 - x : x);
      }
    }

    if (columns.length > 0) {
      rows.set(Math.round(sprite.top + (y * height) / picture.height), [
        sprite.left + (Math.min(...columns) * width) / picture.width,
        sprite.left + ((Math.max(...columns) + 1) * width) / picture.width,
      ]);
    }
  }

  return rows;
}

/** The clear space between two pictures along the street; negative when they overlap. */
export function visibleGap(one, other) {
  let gap = Infinity;

  for (const [row, [left, right]] of one) {
    const across = other.get(row);

    if (across) {
      gap = Math.min(gap, Math.max(across[0] - right, left - across[1]));
    }
  }

  return gap;
}
