import { Interruption } from '../state.js';
import { cane, pimpWhistle, slash } from '../../sounds/index.js';
import { speechBubble } from '../props/speech-bubble.js';
import type { UnitState } from '../state.js';
import { SpawnBehavior, type Starts } from '../action.js';
import { Impact } from '../impact.js';
import { standardWalk } from './walks.js';
import { fighter } from './fighter.js';
import { enemy } from '../declaration.js';
import { hit } from '../hit.js';
import { step } from '../shared/frames.js';
import type { UnitSequence } from '../unit-script.js';
import grin from '../../../assets/graphics/hud/pimp-grin.png';
import gag from '../../../assets/graphics/hud/pimp-idle.png';
import ouch from '../../../assets/graphics/hud/pimp-ouch.png';

// His choices, in percent.
/** At a stride with the player beyond the back of his hand, he stops and calls one of his girls. */
const CALL_PERCENT = 30;

/** He does not call while this many of his girls are on the street. */
const MOST_GIRLS = 2;

/** Strides between one call and the next. */
const CALL_REST_STRIDES = 9;

/** A girl he has called comes on within this many strides. */
const CALL_HOLDS_STRIDES = 8;

/** He stands with his hand up this long while he shouts the name. */
const CALL_MS = 556;

/** The ways in a girl can take when called. Which side she comes from is drawn by lot. */
const GIRL_WAYS_IN = ['street-girl-from-right', 'street-girl-from-left'] as const;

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
export function pimpCrew(): { downs: number; girls: UnitState[] } {
  return { downs: 0, girls: [] };
}

/**
 * The pimp owns the pavement outside the clubs, or says he does. He keeps the player at the end of
 * his cane and backhands him up close with a fistful of rings. His big number is his girls: from
 * beyond arm's reach he whistles and shouts a name, and one of them walks on from the edge of the street.
 * He goes on calling for as long as he is standing. When he goes down, his girls walk out on him. A short, fat man in a
 * feathered hat, he waddles.
 */
export const pimp = enemy({
  name: 'pimp',
  portrait: { rest: grin, idle: gag, dazed: ouch },
  lines: {
    jumpedOver: ['wha', 'oi'],
    defeated: ['bruh'],
    hurt: ['oi', 'yikes'],
    gloat: ['ha'],
    arrive: ['oi'],
    banter: ['oi', 'ha', 'meh'],
  },
  attributes: { health: 6 },
  enters: { right: {} },
  companions: [speechBubble],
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
      let restStrides = 0;
      /** Strides the girl he has called still has to come on, once his words have cleared. */
      let owedStrides = 0;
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

            if (owedStrides > 0) {
              owedStrides = actor.bringGirlOn() ? 0 : owedStrides - 1;
            }

            const distance = actor.horizontalPlayerDistance();

            if (distance < BACKHAND_FROM) {
              yield* actor.backhand();
              yield* actor.stepBack();
            } else if (actor.mayCall()) {
              yield* actor.callGirl();
            } else if (distance < POKE_FROM) {
              yield* actor.pokeCane();
              yield* actor.stepBack();
            } else {
              yield* standardWalk(actor);
            }
          }
        },

        *pokeCane(): UnitSequence {
          yield actor.presentFrame(step(poses.CanePokeDrawBack, { milliseconds: 222, stop: true }));
          actor.setInterruption(Interruption.ByHitsOnly);
          actor.sound(cane, 'the pimp pokes with his cane');
          actor.strike(hits.cane);
          yield actor.presentFrame(step(poses.CanePoke, { milliseconds: 222 }));
          actor.setInterruption(Interruption.ByAnything);
        },

        *backhand(): UnitSequence {
          yield actor.presentFrame(step(poses.BackhandWindup, { milliseconds: 167, stop: true }));
          actor.setInterruption(Interruption.ByHitsOnly);
          actor.sound(slash, 'the pimp backhands');
          actor.strike(hits.backhand);
          yield actor.presentFrame(step(poses.Backhand, { milliseconds: 222 }));
          actor.setInterruption(Interruption.ByAnything);
        },

        /** One stride back, to where the cane reaches and the player's fists do not. */
        *stepBack(): UnitSequence {
          actor.face('reverse');
          yield* standardWalk(actor);
        },

        /** How many of his girls are on the street now. */
        girlsAbout(): number {
          crew.girls = crew.girls.filter(
            (girl) => actor.game.play.unitOf(girl)?.removed === false && girl.role !== undefined,
          );

          return crew.girls.length;
        },

        /** Far enough on for his words to be read, rested, short of girls and in the mood. */
        mayCall(): boolean {
          if (!actor.isInView()) {
            return false;
          }

          if (restStrides > 0) {
            restStrides--;

            return false;
          }

          return actor.girlsAbout() < MOST_GIRLS && actor.chance(CALL_PERCENT);
        },

        /**
         * He whistles and shouts a name, and she comes on from one edge of the street or the other
         * as his words clear: the name and the girl cannot share the street's room. He shouts only
         * when there is room for a girl; with none he walks on and tries again later.
         */
        *callGirl(): UnitSequence {
          const named =
            GIRL_WAYS_IN.some((wayIn) => actor.game.play.hasRoomToSummon(wayIn)) &&
            actor.launch({
              kind: speechBubble.name,
              behavior: SpawnBehavior.GirlNameBubble,
              xOffset: 0,
              yOffset: -1,
              inheritFacing: false,
            });

          if (!named) {
            yield* standardWalk(actor);

            return;
          }

          restStrides = CALL_REST_STRIDES;
          owedStrides = CALL_HOLDS_STRIDES;
          actor.sound(pimpWhistle, 'the pimp whistles for a girl');
          yield actor.presentFrame(
            step(poses.BackhandWindup, { milliseconds: CALL_MS, stop: true }),
          );
        },

        /** One girl, from whichever edge the lot falls on, or from the other if that one is shut. */
        bringGirlOn(): boolean {
          const first = actor.game.randomInteger(GIRL_WAYS_IN.length);

          for (let way = 0; way < GIRL_WAYS_IN.length; way++) {
            const wayIn = GIRL_WAYS_IN[(first + way) % GIRL_WAYS_IN.length];

            if (wayIn !== undefined && actor.game.play.summon(wayIn)) {
              return true;
            }
          }

          return false;
        },
      });

      return actor;
    }),
});
