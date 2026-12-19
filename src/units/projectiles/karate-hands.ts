import type { UnitFactory } from '../unit.js';
import { projectile } from './projectile.js';
import { Impact } from '../impact.js';
import { SpawnBehavior, type Starts } from '../action.js';
import { UnitKind } from '../kinds.js';
import { UnitSize } from '../unit-size.js';
import { type Pose, poseSheet } from '../shared/pose-sheet.js';
import { UNTOUCHABLE } from '../shared/bodies.js';
import { Interruption } from '../state.js';
import { step } from '../shared/frames.js';
import { companion } from '../declaration.js';
import { type Hit, hit } from '../hit.js';
import type { UnitSequence } from '../unit-script.js';

const handsSheet = poseSheet('karate-hands', {
  Diagonal: {
    anchor: 24,
    hurt: UNTOUCHABLE,
    bottomInset: 14,
  },
  Horizontal: {
    anchor: 24,
    hurt: UNTOUCHABLE,
    bottomInset: 4,
  },
});

/** The blast of his hands: it strikes twice where it stands, and is gone when he does something else. */
const hits = {
  /** The first, diagonal blast. */
  diagonal: hit(Impact.Combination, { height: 32, near: 0, far: 32, damage: 2 }),
  /** The second, horizontal one. */
  horizontal: hit(Impact.Combination, { height: 32, near: 0, far: 32, damage: 1 }),
};
const karateHandsUnit: UnitFactory = (game, state) => {
  const base = projectile(game, state);

  const starts: Starts = {
    [SpawnBehavior.Default]: () => actor.firstLinkedImpact(),
    [SpawnBehavior.SecondaryImpact]: () => actor.secondLinkedImpact(),
  };
  const actor = Object.assign(base, {
    starts,

    *firstLinkedImpact(): UnitSequence {
      yield* actor.blast(handsSheet.poses.Diagonal, hits.diagonal);
    },

    *secondLinkedImpact(): UnitSequence {
      yield* actor.blast(handsSheet.poses.Horizontal, hits.horizontal);
    },

    *blast(pose: Pose, blast: Hit): UnitSequence {
      actor.setInterruption(Interruption.ByNothing);
      actor.react('always', () => !actor.partnerCommandMatches(), {
        create: () => actor.vanish(),
      });
      yield actor.presentFrame(step(pose));
      actor.strike(blast);
      yield actor.presentFrame(step(pose));
      actor.strike(blast);
      yield actor.remove();
    },
  });

  return actor;
};

/** The blasts the karate guy fires from his hands. */
export const karateHands = companion({
  name: UnitKind.KarateHands,
  attributes: { size: UnitSize.Prop },
  poses: handsSheet,
  hits,
  unit: () => karateHandsUnit,
});
