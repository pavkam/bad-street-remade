import { Interruption } from '../state.js';
import { grannyProjectile, thugMiddleStrike, thugOuterStrike } from '../../sounds/index.js';
import { SpawnBehavior, type Starts } from '../action.js';
import { Impact } from '../impact.js';
import { pimpHat } from '../projectiles/pimp-hat.js';
import { standardWalk } from './walks.js';
import { fighter } from './fighter.js';
import { enemy } from '../declaration.js';
import { hit } from '../hit.js';
import { step } from '../shared/frames.js';
import type { UnitSequence } from '../unit-script.js';

// His choices, in percent.
/** After a stride out of his cane's reach he stops and throws his hat. */
const THROW_PERCENT = 15;

/** He throws only from farther than this, in world units, and from where he can be seen. */
const THROW_FROM = 120;
const THROW_WITHIN = 220;

/** He pokes with the cane from this close, in world units. */
const POKE_FROM = 76;

/** Closer than this he uses the back of his hand, rings and all. */
const BACKHAND_FROM = 40;

/** He is a short man: his hat's plume is 66 rows up, where a Thug's hair is at 82. */
const SHORT_STANDING = { floor: 24, ceiling: 66 };

/** Whenever he sets off he adjusts his coat first. */
const COMPOSURE_MS = 667;

/**
 * The pimp and his girls: how many pimps have gone down in this game. A girl who sees the number
 * rise walks off, for she works for nobody who is on the floor.
 */
export function pimpCrew(): { downs: number } {
  return { downs: 0 };
}

/**
 * The pimp owns the pavement outside the clubs, or says he does. He keeps the player at the end of
 * his cane, backhands him up close with a fistful of rings, and from afar sometimes throws his hat.
 * When he goes down, his girls walk out on him. A short, fat man in a
 * feathered hat, he waddles.
 */
export const pimp = enemy({
  name: 'pimp',
  attributes: { health: 6 },
  enters: { right: {} },
  companions: [pimpHat],
  poses: {
    WalkLongStride: {
      frames: ['walk-heel-lift'],
      hurt: { near: 12, far: 26, ...SHORT_STANDING },
    },
    WalkFeetTogether: { frames: [{ picture: 'walk-foot-passing', offsetX: -1 }], bearing: 7 },
    WalkFrontFootRaised: { frames: [{ picture: 'walk-heel-down', offsetX: -2 }], bearing: 4 },
    RecoilKneeRaised: {
      frames: ['recoil-head-back'],
      anchor: 48,
      hurt: { near: 20, far: 38, floor: 24, ceiling: 60 },
    },
    KnockdownFaceDown: {
      frames: ['knockdown-settle'],
      anchor: 48,
      hurt: { near: 8, far: 38, floor: 4, ceiling: 26 },
    },
    // Still hit where he lay: only the drawing has started to rise.
    GettingUp: { anchor: 48, hurt: { near: 8, far: 38, floor: 4, ceiling: 26 } },
    KnockbackSeated: {
      frames: ['knockback-feet-together'],
      anchor: 36,
      hurt: { near: 10, far: 24, floor: 24, ceiling: 60 },
    },
    SlamHeadOnly: {
      frames: ['slam-head-lowered'],
      hurt: { near: 6, far: 20, floor: 4, ceiling: 32 },
    },
    CanePokeDrawBack: {
      frames: [{ picture: 'cane-poke-wind', offsetX: -3 }],
      hurt: { near: 8, far: 22, floor: 24, ceiling: 60 },
    },
    CanePoke: { frames: ['cane-poke-retract'] },
    BackhandWindup: { frames: ['backhand-overhead'] },
    Backhand: { frames: ['backhand-retract'], bearing: 4 },
  },
  reactions: {
    stance: 'WalkLongStride',
    walkSecond: 'WalkFeetTogether',
    walkThird: 'WalkFrontFootRaised',
    recoil: 'RecoilKneeRaised',
    grounded: 'KnockdownFaceDown',
    gettingUp: 'GettingUp',
    reel: 'KnockbackSeated',
    head: 'SlamHeadOnly',
  },
  pictureOptions: { common: { anchor: 40, hurt: { near: 16, far: 26, ...SHORT_STANDING } } },
  hits: {
    /** The cane keeps the player at arm's length and a bit more. */
    cane: hit(Impact.Combination, { height: 30, near: 30, far: 100, damage: 1 }),
    /** The back of the hand, with the rings on it. */
    backhand: hit(Impact.Combination, { height: 42, near: 10, far: 70, damage: 2 }),
  },
  unit: ({ poses, hits }) =>
    fighter((base) => {
      const crew = base.game.shared(pimpCrew);
      const fall = base.whenDead.bind(base);
      const starts: Starts = {
        [SpawnBehavior.Default]: () => actor.approach(),
      };
      const actor = Object.assign(base, {
        starts,

        /** Down for good: the girls see it. */
        *whenDead(): UnitSequence {
          crew.downs += 1;
          yield* fall();
        },

        /** Each stride he looks where the player is and picks what reaches. */
        *approach(): UnitSequence {
          actor.face('partner');
          yield actor.presentFrame(
            step(poses.WalkLongStride, { milliseconds: COMPOSURE_MS, stop: true }),
          );

          for (;;) {
            actor.face('partner');

            const distance = actor.horizontalPlayerDistance();

            if (distance < BACKHAND_FROM) {
              yield* actor.backhand();
              yield* actor.stepBack();
            } else if (distance < POKE_FROM) {
              yield* actor.pokeCane();
              yield* actor.stepBack();
            } else if (
              distance > THROW_FROM &&
              distance < THROW_WITHIN &&
              actor.chance(THROW_PERCENT)
            ) {
              yield* actor.throwHat();
            } else {
              yield* standardWalk(actor);
            }
          }
        },

        *pokeCane(): UnitSequence {
          yield actor.presentFrame(step(poses.CanePokeDrawBack, { milliseconds: 222, stop: true }));
          actor.setInterruption(Interruption.ByHitsOnly);
          actor.sound(thugMiddleStrike, 'the pimp pokes with his cane');
          actor.strike(hits.cane);
          yield actor.presentFrame(step(poses.CanePoke, { milliseconds: 222 }));
          actor.setInterruption(Interruption.ByAnything);
        },

        *backhand(): UnitSequence {
          yield actor.presentFrame(step(poses.BackhandWindup, { milliseconds: 167, stop: true }));
          actor.setInterruption(Interruption.ByHitsOnly);
          actor.sound(thugOuterStrike, 'the pimp backhands');
          actor.strike(hits.backhand);
          yield actor.presentFrame(step(poses.Backhand, { milliseconds: 222 }));
          actor.setInterruption(Interruption.ByAnything);
        },

        /** One stride back, to where the cane reaches and the player's fists do not. */
        *stepBack(): UnitSequence {
          actor.face('reverse');
          yield* standardWalk(actor);
        },

        /** A street with a prop in it keeps the hat on his head. */
        *throwHat(): UnitSequence {
          yield actor.presentFrame(step(poses.BackhandWindup, { milliseconds: 222, stop: true }));

          const thrown = actor.launch({
            kind: pimpHat.name,
            behavior: SpawnBehavior.Default,
            xOffset: 10,
            yOffset: 48,
            inheritFacing: true,
          });

          if (thrown) {
            actor.sound(grannyProjectile, 'the pimp throws his hat');
          }

          yield actor.presentFrame(step(poses.CanePoke, { milliseconds: 222 }));
        },
      });

      return actor;
    }),
});
