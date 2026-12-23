import { speechBubble } from '../props/speech-bubble.js';
import { hasCatOnFace, kickHeldOut } from '../player.js';
import { Interruption } from '../state.js';
import type { Unit } from '../unit.js';
import type { UnitState } from '../state.js';
import type { BlowPrice } from './index.js';
import { catScreech, catYowl, kick } from '../../sounds/index.js';
import { type ActionSelection, responses, SpawnBehavior, type Starts } from '../action.js';
import { Impact } from '../impact.js';
import { Facing } from '../facing.js';
import { fighter } from './fighter.js';
import { enemy } from '../declaration.js';
import { hit } from '../hit.js';
import { Band, body, Span } from '../shared/bodies.js';
import { hop, step } from '../shared/frames.js';
import type { UnitSequence } from '../unit-script.js';
import grin from '../../../assets/graphics/hud/cat-grin.png';
import gag from '../../../assets/graphics/hud/cat-idle.png';
import ouch from '../../../assets/graphics/hud/cat-ouch.png';

/** Every pose is hit in the same place; only the drawing differs. */
const BODY = { anchor: 48, hurt: body(Span.broad, Band.low) } as const;

/** What the player scores for catching the cat with the low grab, when nobody has hit it or its lady. */
const CAUGHT_POINTS = 1000;

/** Its run, in world units per second: quicker than the bulldog. */
const RUN_SPEED = 108;

/** The leap's height gained in each frame: it goes for the face, so it rises higher than a bulldog. */
// eslint-disable-next-line @typescript-eslint/no-magic-numbers -- heights, one per frame
const LEAP = [12, 10, 7, 2, 0, -2, -7, -10] as const;

/**
 * The runaway cat and the lady after it: which cat is loose, whether it has been caught, and whether
 * the player has hit either of them. One chase is on the street at a time.
 */
export function catChase(): {
  cat: UnitState | undefined;
  caught: boolean;
  touched: boolean;
  /** Its lady has it in her arms, drawn there with her. */
  carried: boolean;
  /** It has gone for the player at least once. Until then it is too fresh for her to catch. */
  leapt: boolean;
} {
  return {
    cat: undefined,
    caught: false,
    touched: false,
    carried: false,
    leapt: false,
  };
}

/** Drawings of its paws for each time they go round, and how long each lasts. */
const RAKE_DRAWINGS = 4;
const RAKE_POSE_MS = 111;

/** A kick held out meets the leaping cat from this far off, a leg and a bit. */
const KICK_MEETS_FROM = 90;

/** After a scratch it waits this many drawings for him to be shown with it on his face. */
const GRIP_WAIT_DRAWINGS = 2;

/** What you say to it when you catch it. */
export const goodKitty = speechBubble('good-kitty-bubble', {
  BubbleGoodKitty: 'cat/bubble-good-kitty',
});

/**
 * The cat has got away from its lady and takes it out on the player: it runs up and leaps at his
 * face, where it clings and claws for about three seconds whatever he does. It is nobody to hit. The
 * low grab catches it, and so does its lady when it runs into her; a caught cat goes home. Its pictures are
 * stand-ins: the Bulldog's drawings in ginger.
 */
export const cat = enemy({
  name: 'cat',
  portrait: { rest: grin, idle: gag, dazed: ouch },
  companions: [goodKitty],
  // Too low and too quick for kicked dirt, on the ground or in the air.
  attributes: {
    health: 2,
    timeoutMilliseconds: 26667,
    unanswered: [Impact.Dust],
    bystander: true,
  },
  poses: {
    HopCrouched: { frames: [{ picture: 'hop-push-off', offsetX: 1 }], ...BODY, bearing: 4 },
    HopUpright: { frames: ['hop-feet-tucked'], ...BODY, bearing: 5 },
    WalkCrouched: {
      frames: [{ picture: 'hop-push-off', offsetX: 1 }],
      ...BODY,
      bearing: 4,
      picture: 'HopCrouched',
    },
    LeapingBite: { frames: ['bite-paws-up'], ...BODY, bearing: 4 },
    KnockdownOnBack: { frames: ['knockdown-paws-up'], ...BODY, bearing: 2 },
    GettingUp: { ...BODY, bearing: 4 },
    BarkMouthOpen: { frames: [{ picture: 'bark-jaw-raised', offsetX: 2 }], ...BODY, bearing: 6 },
    TurnFacingFront: { frames: ['turn-head-tipped'], ...BODY, bearing: 4 },
  },
  reactions: {
    stance: 'HopCrouched',
    walkSecond: 'HopUpright',
    walkThird: 'WalkCrouched',
    recoil: 'LeapingBite',
    grounded: 'KnockdownOnBack',
    gettingUp: 'GettingUp',
    reel: 'BarkMouthOpen',
    head: 'TurnFacingFront',
  },
  enters: { right: {} },
  hits: {
    /** Claws in the face. */
    scratch: hit(Impact.Smother, { height: 44, near: 14, far: 40, damage: 1 }),
  },
  unit: ({ poses, hits }) =>
    fighter((base) => {
      const chase = base.game.shared(catChase);
      const starts: Starts = {
        [SpawnBehavior.Default]: () => actor.approach(),
      };
      const drawn = base.sprite.bind(base);
      /** Its last scratch landed, so the cat in the player's picture is this one. */
      let gripping = false;
      const actor = Object.assign(base, {
        starts,

        /** On the player's face or in its lady's arms it is part of their drawing, not its own. */
        sprite(...pose: Parameters<typeof drawn>): ReturnType<typeof drawn> {
          return actor.onFace() || chase.carried ? undefined : drawn(...pose);
        },

        /** The player is shown with this cat on his face. Read off his picture, so it cannot go stale. */
        onFace(): boolean {
          return gripping && hasCatOnFace(actor.game.play.player);
        },

        /** Caught: it goes home, and the player is paid if nobody was hit. GOOD KITTY! */
        whenGrabbed(holder: Unit): void {
          if (chase.caught) {
            return;
          }

          holder.launch({
            kind: goodKitty.name,
            behavior: SpawnBehavior.Default,
            xOffset: 24,
            yOffset: -1,
            inheritFacing: false,
          });
          chase.caught = true;
          actor.state.timeout.passed = true;

          if (!chase.touched) {
            actor.award(CAUGHT_POINTS);
          }
        },

        /** It is nobody to hit: a blow scores the player nothing, and costs him what catching it pays. */
        payBlow({ stamina }: BlowPrice): void {
          chase.touched = true;
          actor.loseStamina(stamina);
        },

        /** It cannot be lifted. */
        answerToImpact: responses(base.answerToImpact, {
          [Impact.Lift]: (): ActionSelection | undefined => undefined,
        }),

        *approach(): UnitSequence {
          actor.react('interruptible', {
            when: () => !chase.carried && actor.isPlayerWithinStageReach(),
            play: () => actor.nearAttack(),
          });

          for (;;) {
            if (chase.carried) {
              // Its lady walks off with it.
              actor.setInterruption(Interruption.ByNothing);
              yield actor.remove();

              return;
            }

            yield* actor.hop();
            actor.face('partner');
          }
        },

        *hop(): UnitSequence {
          actor.face('forward');
          yield actor.presentFrame(
            step(poses.HopCrouched, { milliseconds: 111, unitsPerSecond: RUN_SPEED }),
          );
          yield* actor.presentFrames(hop([2, 1]).map((shift) => step(poses.HopUpright, { shift })));
          yield actor.presentFrame(step(poses.HopCrouched, { milliseconds: 111 }));
        },

        *nearAttack(): UnitSequence {
          yield actor.presentFrame(step(poses.HopUpright, { ground: true }));
          yield* actor.leapAttack();
          yield actor.refresh();
        },

        *leapAttack(): UnitSequence {
          chase.leapt = true;
          actor.sound(catYowl, 'the cat yowls');
          yield actor.presentFrame(step(poses.LeapingBite, { shift: 14, unitsPerSecond: 135 }));
          actor.scratchInFlight();
          yield* actor.presentFrames(LEAP.map((shift) => step(poses.LeapingBite, { shift })));
          actor.stopReaction('interruptible');
          yield actor.presentFrame(step(poses.HopCrouched, { shift: -14 }));
          yield actor.presentFrame(step(poses.HopCrouched, { milliseconds: 167, shift: -12 }));
        },

        /** Each frame of the leap tries to scratch; the leap goes on where it was when nothing is in reach. */
        scratchInFlight(): void {
          actor.react('interruptible', {
            when: () => true,
            play: () => actor.linkedAttack(),
            setAside: true,
          });
        },

        /**
         * It has him by the face. It stays there, out of everybody's reach, for as long as he is
         * drawn with it, and screeches each time its paws go round, then drops off.
         */
        *cling(): UnitSequence {
          const hold = step(poses.LeapingBite, { milliseconds: RAKE_POSE_MS, stop: true });

          gripping = true;
          actor.setInterruption(Interruption.ByNothing);

          // His picture follows the scratch by a turn or two. One who was already down never shows it.
          for (let wait = 0; wait < GRIP_WAIT_DRAWINGS && !actor.onFace(); wait++) {
            yield actor.presentFrame(hold);
          }

          while (actor.onFace()) {
            actor.sound(catScreech, 'the cat on his face screeches');

            for (let drawing = 0; drawing < RAKE_DRAWINGS && actor.onFace(); drawing++) {
              yield actor.presentFrame(hold);
            }
          }

          gripping = false;
          actor.setInterruption(Interruption.ByAnything);
        },

        /**
         * It leapt into a kick: a leg held out towards it meets it before its claws meet his face.
         * It is a blow like any other, so catching it afterwards pays nothing.
         */
        meetsKick(): boolean {
          const { player } = actor.game.play;
          const boot = kickHeldOut(player);
          const kicker = actor.game.play.unitOf(player);
          const ahead = actor.state.seen.projectedX - player.seen.projectedX;
          const facesIt = (player.seen.facing === Facing.Right) === ahead > 0;

          if (
            boot === undefined ||
            kicker === undefined ||
            !facesIt ||
            Math.abs(ahead) > KICK_MEETS_FROM
          ) {
            return false;
          }

          actor.sound(kick, 'the kick meets the leaping cat');
          actor.receiveHit(kicker, boot);

          return true;
        },

        *linkedAttack(): UnitSequence {
          if (!chase.carried && actor.meetsKick()) {
            yield actor.resume();

            return;
          }

          if (chase.carried || !actor.strike(hits.scratch)) {
            actor.scratchInFlight();
            yield actor.resume();

            return;
          }

          yield* actor.cling();
          yield actor.presentFrame(step(poses.HopCrouched, { ground: true }));
          actor.face('reverse');
          yield* actor.hop();
          yield* actor.hop();
          yield actor.refresh();
        },
      });

      chase.cat = actor.state;
      chase.caught = false;
      chase.touched = false;
      chase.carried = false;
      chase.leapt = false;

      return actor;
    }),
});
