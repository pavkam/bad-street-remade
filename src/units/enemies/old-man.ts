import { speechBubble } from '../props/speech-bubble.js';
import { HoldState } from '../hold.js';
import { Interruption } from '../state.js';
import { cane } from '../../sounds/index.js';
import { SpawnBehavior, type Starts } from '../action.js';
import { Impact } from '../impact.js';
import type { BlowPrice } from './index.js';
import { fourFrameExit } from './walks.js';
import { fighter } from './fighter.js';
import { enemy } from '../declaration.js';
import { hit } from '../hit.js';
import { step } from '../shared/frames.js';
import type { Unit } from '../unit.js';
import type { UnitSequence } from '../unit-script.js';
import grin from '../../../assets/graphics/hud/old-man-grin.png';
import gag from '../../../assets/graphics/hud/old-man-idle.png';
import ouch from '../../../assets/graphics/hud/old-man-ouch.png';

/** His stroll, in world units per second: half a granny's pace. */
const STROLL_SPEED = 27;

/** Cross, he keeps a granny's pace. */
const CROSS_SPEED = 54;

/** A fight this close to him, in world units, makes him cross. */
const FIGHT_NEAR = 120;

/** He swings the cane from this close, in world units. The cane reaches a little farther. */
const CANE_FROM = 56;

/** Strides he stays cross after the last fight he saw. */
const CROSS_STRIDES = 12;

/** What the player scores when the old man finishes his walk without a hand laid on him. */
const LEFT_IN_PEACE_POINTS = 500;

/** Calm, he may still take against a player who walks this close to him, in world units. */
const OUTBURST_NEAR = 72;

/** The chance, in percent and at each stride with the player that close, that he does. */
const OUTBURST_PERCENT = 20;

/** He holds the cane up this long before it can come down: the time there is to step away. */
const OUTBURST_WARNING_MS = 889;

/** The chance, in percent, that the raised cane comes down on a player who has not moved away. */
const OUTBURST_STRIKE_PERCENT = 65;

/** Strides he walks on in peace after an outburst. */
const OUTBURST_REST_STRIDES = 10;

/** Blows of the cane he deals for each fight he saw. Then he has made his point. */
const CANE_SWINGS = 3;

/**
 * How the old man's temper stands: the strides he stays cross, the blows he still means to deal, and
 * the player's teeth as he last saw them.
 */
interface Temper {
  crossStrides: number;
  swingsLeft: number;
  seenHealth: number | undefined;
  /** The player has struck him. */
  touched: boolean;
  /** Strides before he can take against the player again for nothing. */
  restStrides: number;
  /** He has said what he thinks of the player in this cross spell. */
  spoken: boolean;
}

export const damnKids = speechBubble('damn-kids-bubble', {
  BubbleDamnKids: 'old-man/bubble-damn-kids',
});

/**
 * The old man is out for a walk. He crosses the street slowly and minds his own business until
 * somebody fights near him or lays a hand on him. Then he goes for the player with his cane, and the
 * cane lands on anyone in its way, thugs included. Left alone for a while he calms down and
 * strolls on. His pictures are stand-ins: Granny's drawings in a green coat.
 */
export const oldMan = enemy({
  name: 'old-man',
  portrait: { rest: grin, idle: gag, dazed: ouch },
  lines: {
    jumpedOver: ['wha', 'hmph'],
    defeated: ['rude'],
    hurt: ['rude', 'oi'],
    gloat: ['ha', 'hmph'],
    arrive: ['hmph'],
    banter: ['hmph', 'meh', 'wha'],
  },
  companions: [damnKids],
  // Dirt kicked his way is not a hand laid on him: he does not so much as blink.
  attributes: { unanswered: [Impact.Dust], bystander: true },
  poses: {
    WalkLongStride: {
      frames: [{ picture: 'walk-heel-lift', offsetX: -1 }],
      hurt: { near: 16, far: 36, floor: 10, ceiling: 64 },
      bearing: 11,
    },
    WalkFeetTogether: {
      frames: [{ picture: 'walk-foot-passing', offsetX: -1 }],
      hurt: { near: 18, far: 36, floor: 10, ceiling: 64 },
      bearing: 12,
    },
    WalkReturnStride: {
      frames: [{ picture: 'walk-heel-lift', offsetX: -1 }],
      anchor: 48,
      hurt: { near: 16, far: 36, floor: 10, ceiling: 64 },
      bearing: 11,
      picture: 'WalkLongStride',
    },
    WalkReturnFeetTogether: {
      frames: [{ picture: 'walk-foot-passing', offsetX: -1 }],
      anchor: 48,
      hurt: { near: 18, far: 36, floor: 10, ceiling: 64 },
      bearing: 12,
      picture: 'WalkFeetTogether',
    },
    RecoilHunched: {
      frames: ['recoil-knee-up'],
      anchor: 40,
      hurt: { near: 14, far: 38, floor: 10, ceiling: 64 },
      bearing: 8,
    },
    KnockdownFaceDown: {
      frames: ['knockdown-settle'],
      hurt: { near: 26, far: 40, floor: 10, ceiling: 40 },
    },
    // Still hit where he lay: only the drawing has started to rise.
    GettingUp: { hurt: { near: 26, far: 40, floor: 10, ceiling: 40 }, bearing: 2 },
    KnockbackSeated: {
      frames: ['knockback-legs-forward'],
      hurt: { near: 26, far: 40, floor: 10, ceiling: 50 },
    },
    SlamHeadOnly: {
      frames: ['slam-head-lowered'],
      hurt: { near: 0, far: 0, floor: 0, ceiling: 0 },
      bearing: 14,
    },
    CaneRaised: {
      frames: ['cane-raised-high'],
      hurt: { near: 14, far: 38, floor: 10, ceiling: 64 },
    },
    CaneDown: {
      frames: ['cane-down-follow'],
      hurt: { near: 14, far: 38, floor: 10, ceiling: 64 },
      bearing: 8,
    },
  },
  reactions: {
    stance: 'WalkLongStride',
    walkSecond: 'WalkFeetTogether',
    walkThird: 'WalkReturnStride',
    walkFourth: 'WalkReturnFeetTogether',
    recoil: 'RecoilHunched',
    grounded: 'KnockdownFaceDown',
    gettingUp: 'GettingUp',
    reel: 'KnockbackSeated',
    head: 'SlamHeadOnly',
  },
  pictureOptions: { common: { anchor: 48 } },
  enters: {
    right: { health: 3, timeoutMilliseconds: 22222 },
    left: { health: 3, timeoutMilliseconds: 22222 },
  },
  /** The cane comes down on everyone in front of him. */
  hits: {
    cane: hit(Impact.Combination, { height: 40, near: 20, far: 80, damage: 1, targets: 'all' }),
  },
  unit: ({ poses, hits }) =>
    fighter((base) => {
      const temper: Temper = {
        crossStrides: 0,
        swingsLeft: 0,
        seenHealth: undefined,
        touched: false,
        restStrides: 0,
        spoken: false,
      };
      const starts: Starts = {
        [SpawnBehavior.Default]: () => actor.stroll(),
      };
      const actor = Object.assign(base, {
        starts,

        /** Anyone who lays a hand on him has started a fight. */
        whenStruck(): void {
          temper.touched = true;
          actor.loseTemper();
        },

        /** He is nobody to hit: a blow costs him his teeth and scores the player nothing. */
        payBlow({ stamina }: BlowPrice): void {
          actor.loseStamina(stamina);
        },

        loseTemper(): void {
          if (temper.swingsLeft === 0) {
            temper.spoken = false;
          }

          temper.crossStrides = CROSS_STRIDES;
          temper.swingsLeft = CANE_SWINGS;
        },

        /** DAMN KIDS! over his head. False when the street has no room for the words. */
        shout(): boolean {
          return actor.launch({
            kind: damnKids.name,
            behavior: SpawnBehavior.Default,
            xOffset: 0,
            yOffset: -1,
            inheritFacing: false,
          });
        },

        /**
         * Calm, with the player close by: now and then he takes against him anyway. He never does it
         * without the words, so the cane is never a surprise.
         */
        takesAgainstPlayer(): boolean {
          if (temper.restStrides > 0) {
            temper.restStrides--;

            return false;
          }

          return (
            actor.horizontalPlayerDistance() < OUTBURST_NEAR &&
            actor.chance(OUTBURST_PERCENT) &&
            actor.shout()
          );
        },

        /**
         * He shouts and holds the cane up. A player who is still in front of it when the wait is over
         * may get it; one who has stepped away does not.
         */
        *outburst(): UnitSequence {
          temper.restStrides = OUTBURST_REST_STRIDES;
          actor.face('partner');
          yield actor.presentFrame(
            step(poses.CaneRaised, { milliseconds: OUTBURST_WARNING_MS, stop: true }),
          );

          const stayed = actor.horizontalPlayerDistance() < CANE_FROM;

          if (stayed && actor.chance(OUTBURST_STRIKE_PERCENT)) {
            actor.setInterruption(Interruption.ByHitsOnly);
            actor.sound(cane, 'the old man brings his cane down');
            actor.strike(hits.cane);
          }

          yield actor.presentFrame(step(poses.CaneDown, { milliseconds: 222 }));
          actor.setInterruption(Interruption.ByAnything);
          // The teeth his own cane cost are no news to him.
          temper.seenHealth = actor.game.play.player.health;
        },

        /** Cross, he does not care whom the cane lands on. */
        canStrike(target: Unit): boolean {
          return target !== actor;
        },

        /** His walk is over. Left in peace, he is worth more than any thug. */
        *whenTimedOut(): UnitSequence {
          if (!temper.touched) {
            actor.award(LEFT_IN_PEACE_POINTS);
          }

          yield* fourFrameExit(actor);
        },

        /**
         * A fight near him: within his hearing the player has just landed a blow or just lost
         * teeth. He looks once a stride.
         */
        seesFight(): boolean {
          const { player } = actor.game.play;
          const before = temper.seenHealth;

          temper.seenHealth = player.health;

          if (actor.horizontalPlayerDistance() >= FIGHT_NEAR) {
            return false;
          }

          return (
            player.holdState === HoldState.Selected ||
            (before !== undefined && player.health < before)
          );
        },

        /** Calm, he walks on at his own pace; cross, he goes for the player and swings from close by. */
        *stroll(): UnitSequence {
          for (;;) {
            if (actor.seesFight()) {
              actor.loseTemper();
            }

            if (temper.crossStrides === 0 || temper.swingsLeft === 0) {
              temper.crossStrides = 0;

              if (actor.takesAgainstPlayer()) {
                yield* actor.outburst();
              } else {
                yield* actor.stride(STROLL_SPEED);
              }
            } else if (actor.horizontalPlayerDistance() < CANE_FROM) {
              actor.face('partner');
              temper.swingsLeft--;

              // The first blow of a spell comes with the words.
              if (!temper.spoken) {
                temper.spoken = true;
                actor.shout();
              }

              yield* actor.swingCane();
              // The teeth his own cane cost are no news to him.
              temper.seenHealth = actor.game.play.player.health;
            } else {
              actor.face('partner');
              temper.crossStrides--;
              yield* actor.stride(CROSS_SPEED);
            }
          }
        },

        *stride(unitsPerSecond: number): UnitSequence {
          yield actor.presentFrame(
            step(poses.WalkLongStride, { milliseconds: 222, unitsPerSecond }),
          );
          yield actor.presentFrame(step(poses.WalkFeetTogether, { milliseconds: 222 }));
        },

        *swingCane(): UnitSequence {
          yield actor.presentFrame(step(poses.CaneRaised, { milliseconds: 333, stop: true }));
          actor.setInterruption(Interruption.ByHitsOnly);
          actor.sound(cane, 'the old man swings his cane');
          actor.strike(hits.cane);
          yield actor.presentFrame(step(poses.CaneDown, { milliseconds: 222 }));
          actor.setInterruption(Interruption.ByAnything);
        },
      });

      return actor;
    }),
});
