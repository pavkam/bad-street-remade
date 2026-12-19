import type { UnitFactory } from '../unit.js';
import { UnitKind } from '../kinds.js';
import { UnitSize } from '../unit-size.js';
import { poseSheet } from '../shared/pose-sheet.js';
import { UNTOUCHABLE } from '../shared/bodies.js';
import { projectile, STRAIGHT_THROW } from './projectile.js';
import type { ActionSelection } from '../action.js';
import { companion } from '../declaration.js';

const purseSheet = poseSheet(
  'granny-purse',
  {
    Purse: { anchor: 24, hurt: UNTOUCHABLE, bottomInset: 16 },
    // These two pictures are reached by the karate hands' pose numbers.
    BlastDiagonal: {
      anchor: 24,
      hurt: UNTOUCHABLE,
      bottomInset: 14,
      picture: 'karate-hands/diagonal',
    },
    BlastHorizontal: {
      anchor: 24,
      hurt: UNTOUCHABLE,
      bottomInset: 4,
      picture: 'karate-hands/horizontal',
    },
  },
  { thrownFirst: 'Purse' },
);

/** The purse a granny throws: it flies straight until it hits the player or leaves the screen. */
const grannyPurseUnit: UnitFactory = (game, state) => {
  const base = projectile(game, state);
  const actor = Object.assign(base, {
    initialBehavior(): ActionSelection {
      return actor.flyFromStart(STRAIGHT_THROW);
    },
  });

  return actor;
};

/** The purse the granny throws. */
export const grannyPurse = companion({
  name: UnitKind.GrannyPurse,
  attributes: { size: UnitSize.Prop },
  poses: purseSheet,
  unit: () => grannyPurseUnit,
});
