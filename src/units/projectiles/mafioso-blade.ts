import type { UnitFactory } from '../unit.js';
import { projectile } from './projectile.js';
import { Impact } from '../impact.js';
import { SpawnBehavior, type Starts } from '../action.js';
import { UnitKind } from '../kinds.js';
import { UnitSize } from '../unit-size.js';
import { poseSheet } from '../shared/pose-sheet.js';
import { UNTOUCHABLE } from '../shared/bodies.js';
import { Interruption } from '../state.js';
import { step } from '../shared/frames.js';
import { companion } from '../declaration.js';
import { hit } from '../hit.js';
import type { UnitSequence } from '../unit-script.js';

const bladeSheet = poseSheet('mafioso-blade', {
  Horizontal: {
    anchor: 24,
    hurt: UNTOUCHABLE,
    bottomInset: 32,
  },
  Diagonal: { anchor: 24, hurt: UNTOUCHABLE, bottomInset: 2 },
});

/** How far back along the facing the blade jumps between the two halves of a crossing cut. */
const CROSSING_SHIFT = -80;

/** The blade of one strike. It is gone as soon as the mafioso does something else. */
const hits = {
  /** The horizontal cut. */
  upperCut: hit(Impact.Combination, { height: 40, near: -20, far: 30, damage: 1 }),
  /** The diagonal cut. */
  lowerCut: hit(Impact.Combination, { height: 32, near: -20, far: 30, damage: 2 }),
};
const mafiosoBladeUnit: UnitFactory = (game, state) => {
  const base = projectile(game, state);

  const starts: Starts = {
    [SpawnBehavior.Default]: () => actor.doubleLinkedImpact(),
    [SpawnBehavior.UpperImpact]: () => actor.upperLinkedImpact(),
    [SpawnBehavior.LowerImpact]: {
      play: () => actor.lowerLinkedImpact(),
      policy: { allowsLinkedFollowup: false },
    },
    [SpawnBehavior.CrossingImpact]: () => actor.crossingLinkedImpact(),
  };
  const actor = Object.assign(base, {
    starts,

    *whenDead(): UnitSequence {
      yield* actor.crossingLinkedImpact();
    },

    /** The blade vanishes as soon as the swing that spawned it is no longer the owner's command. */
    beginLinkedImpact(): void {
      actor.react('always', () => !actor.partnerCommandMatches(), {
        create: () => actor.vanish(),
      });
    },

    *doubleLinkedImpact(): UnitSequence {
      actor.setInterruption(Interruption.ByNothing);
      actor.beginLinkedImpact();
      yield* actor.upperCut();
      yield* actor.lowerCut();
      yield actor.remove();
    },

    *upperLinkedImpact(): UnitSequence {
      actor.setInterruption(Interruption.ByNothing);
      actor.beginLinkedImpact();
      yield* actor.upperCut();
      yield actor.remove();
    },

    *lowerLinkedImpact(): UnitSequence {
      actor.setInterruption(Interruption.ByNothing);
      actor.beginLinkedImpact();
      yield* actor.lowerCut();
      yield actor.remove();
    },

    *upperCut(): UnitSequence {
      actor.strike(hits.upperCut);
      yield actor.presentFrame(step(bladeSheet.poses.Horizontal));
      yield actor.presentFrame(step(bladeSheet.poses.Horizontal));
    },

    *lowerCut(): UnitSequence {
      actor.strike(hits.lowerCut);
      yield actor.presentFrame(step(bladeSheet.poses.Diagonal));
      yield actor.presentFrame(step(bladeSheet.poses.Diagonal));
    },

    /** Cuts across the player, jumps back, turns round and cuts again. */
    *crossingLinkedImpact(): UnitSequence {
      actor.setInterruption(Interruption.ByNothing);
      actor.beginLinkedImpact();
      actor.strike(hits.upperCut);
      yield actor.presentFrame(step(bladeSheet.poses.Horizontal));
      actor.strike(hits.lowerCut);
      yield actor.presentFrame(step(bladeSheet.poses.Diagonal));
      actor.nudge(CROSSING_SHIFT);
      actor.face('reverse');
      actor.strike(hits.lowerCut);
      yield actor.presentFrame(step(bladeSheet.poses.Diagonal));
      actor.strike(hits.upperCut);
      yield actor.presentFrame(step(bladeSheet.poses.Horizontal));
      yield actor.remove();
    },
  });

  return actor;
};

/** The blade of the mafioso, thrown out ahead of him with every strike. */
export const mafiosoBlade = companion({
  name: UnitKind.MafiosoBlade,
  attributes: { size: UnitSize.Prop },
  poses: bladeSheet,
  hits,
  unit: () => mafiosoBladeUnit,
});
