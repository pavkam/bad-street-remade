import type { UnitFactory } from '../unit.js';
import { enemyUnit } from './enemy.js';
import type { Portrait } from './index.js';
import { CenterBand, ENTER_FROM_RIGHT_X } from '../../geometry.js';
import { Facing } from '../facing.js';
import { Interruption, type UnitState } from '../state.js';
import { type ActionSelection, responses, SpawnBehavior, type Starts } from '../action.js';
import { Impact } from '../impact.js';
import { bomb } from '../props/bomb.js';
import { flyingHeart } from '../props/flying-heart.js';
import { enemy } from '../declaration.js';
import { enterFacingLeftAt } from '../entry.js';
import { step } from '../shared/frames.js';
import type { UnitSequence } from '../unit-script.js';
import { coatFlap } from '../../sounds/index.js';
import grin from '../../../assets/graphics/hud/shorty-grin.png';
import gag from '../../../assets/graphics/hud/shorty-idle.png';
import ouch from '../../../assets/graphics/hud/shorty-ouch.png';

/** Where he comes in again on the right. */
const RIGHT_ENTRY_X = 479;

/** The player is near him within this many world units. */
const NEAR_RANGE = 60;

/** How often, in percent, he does not try the bomb. The bomb and the heart are never both offered. */
const SKIP_BOMB_PERCENT = 25;

const WALKS = 3;

const RUNS = 3;

/**
 * Walks about until he meets the player, opens his coat and drops a bomb or a heart, then runs off.
 * The invisible one does the same without a picture, so a step names a part of the sheet, not a pose.
 */
export const shortyUnit: UnitFactory = (game, state) => {
  const base = enemyUnit(game, state);

  const starts: Starts = {
    [SpawnBehavior.Default]: () => actor.patrol(),
    [SpawnBehavior.Patrol]: () => actor.patrol(),
  };
  const originalTakePartner = base.takePartner;
  const actor = Object.assign(base, {
    starts,

    answerToImpact: responses(base.answerToImpact, {
      [Impact.Knockdown]: (): ActionSelection =>
        actor.select(() => actor.patrol(), 'impact:Knockdown', {
          facingOnRefresh: Facing.Left,
        }),
    }),

    *whenTimedOut(): UnitSequence {
      yield* actor.patrol();
    },

    watchForPlayer(): void {
      actor.react('always', {
        when: () => actor.playerEncounterTriggered(),
        play: () => actor.playerEncounter(),
      });
    },

    *pauseAndPatrol(): UnitSequence {
      for (;;) {
        yield actor.presentFrame(step('stance', { milliseconds: 222, stop: true }));
        yield actor.presentFrame(step('stance', { milliseconds: 222 }));

        do {
          yield* actor.walk();
        } while (actor.carriedCountLeft(WALKS));
      }
    },

    *patrol(): UnitSequence {
      actor.setInterruption(Interruption.ByNothing);
      actor.clearLinkAndPlaceOnRight();
      actor.face('partner');
      actor.watchForPlayer();

      do {
        yield* actor.walk();
      } while (actor.carriedCountLeft(WALKS));

      yield* actor.pauseAndPatrol();
    },

    *leaveScene(): UnitSequence {
      actor.leaveAtScreenEdge();

      for (;;) {
        actor.face('partner');
        actor.face('reverse');
        yield* actor.run();
      }
    },

    *playerEncounter(): UnitSequence {
      if (!actor.hasTimeoutEvent()) {
        if (actor.forgetEncounter()) {
          do {
            actor.face('partner');
            actor.face('reverse');
            yield* actor.run();
          } while (actor.carriedCountLeft(RUNS));

          actor.watchForPlayer();
          actor.face('partner');
          yield* actor.pauseAndPatrol();

          return;
        }

        // Nobody hears a coat where there is nobody to be seen (bomb-drop.ts).
        if (actor.sprite()) {
          actor.sound(coatFlap, 'shorty opens his coat');
        }

        yield actor.presentFrame(step('openCoat', { milliseconds: 111, stop: true }));

        // Both are tried, and the street has room for one of them: that is what keeps him from dropping both.
        if (!actor.chance(SKIP_BOMB_PERCENT) && !actor.launchBomb()) {
          yield actor.presentFrame(step('openCoat', { milliseconds: 222, stop: true }));
          yield* actor.leaveScene();

          return;
        }

        actor.launchHeart();
        yield actor.presentFrame(step('openCoat', { milliseconds: 222, stop: true }));
      }

      yield* actor.leaveScene();
    },

    launchBomb(): boolean {
      return actor.launch({
        kind: bomb.name,
        behavior: SpawnBehavior.Bomb,
        xOffset: 34,
        // It stands on the pavement under the open coat from the start.
        yOffset: -22,
        inheritFacing: true,
      });
    },

    launchHeart(): boolean {
      return actor.launch({
        kind: flyingHeart.name,
        behavior: SpawnBehavior.Collectable,
        xOffset: 34,
        yOffset: -11,
        inheritFacing: true,
      });
    },

    *walk(): UnitSequence {
      yield actor.presentFrame(step('stance', { milliseconds: 111, unitsPerSecond: 54 }));
      yield actor.presentFrame(step('walkSecond', { milliseconds: 111 }));
      yield actor.presentFrame(step('walkThird', { milliseconds: 111 }));
    },

    *run(): UnitSequence {
      yield actor.presentFrame(step('stance', { unitsPerSecond: 108 }));
      yield actor.presentFrame(step('walkSecond'));
      yield actor.presentFrame(step('walkThird'));
    },

    /**
     * RULE (pinned by tests/shorty-link.test.mjs): the link and Shorty's encounter count
     * share one value, so linking Shorty to anyone but the player leaves
     * it as having had an encounter (a bomb's blast, for one), and linking it to the player
     * clears it. Every writer of a link goes through here. (The count itself is a yes or no here: play
     * cannot count to 256.)
     */
    takePartner(other: UnitState): void {
      originalTakePartner(other);
      actor.hadEncounter = other !== actor.game.play.player;
    },

    /**
     * Whether he has met the player. The spawn links him to the player before anything reads it, so it
     * belongs to the unit.
     */
    hadEncounter: false,

    /** Forgets the encounter and says whether there had been one near the player. */
    forgetEncounter(): boolean {
      const hadEncounter = actor.hadEncounter;

      actor.takePartner(actor.game.play.player);

      return hadEncounter;
    },

    hasTimeoutEvent(): boolean {
      return actor.state.timeout.passed;
    },

    /**
     * Whether he turns to the player: at once when his time is up or he stands in the middle of the
     * screen; otherwise only when the player is close, and then he remembers it.
     */
    playerEncounterTriggered(): boolean {
      if (actor.hasTimeoutEvent()) {
        return true;
      }

      const x = actor.state.seen.projectedX;

      if (x >= CenterBand.start && x < CenterBand.end) {
        return true;
      }

      const near = actor.horizontalPlayerDistance() < NEAR_RANGE;

      if (near) {
        actor.hadEncounter = true;
      }

      return near;
    },

    /** He starts over on the right, unless the player is on the left. */
    clearLinkAndPlaceOnRight(): void {
      actor.takePartner(actor.game.play.player);

      if (actor.game.play.player.seen.projectedX >= CenterBand.divide) {
        actor.state.x = RIGHT_ENTRY_X;
      }
    },
  });

  return actor;
};

/** He enters this far nearer the street than the usual entry from the right. */
const ENTRY_NEARER_UNITS = 40;

/** His face on the status panel. Invisible or not, he keeps his hat. */
export const shortyPortrait: Portrait = { rest: grin, idle: gag, dazed: ouch };

/** Shorty opens his coat to drop a bomb or a heart. */
export const shorty = enemy({
  name: 'shorty',
  portrait: shortyPortrait,
  lines: {
    jumpedOver: ['eek'],
    defeated: ['zoinks', 'eek'],
    hurt: ['eek'],
    gloat: ['ha'],
    arrive: ['oi', 'eek'],
    banter: ['oi', 'ha', 'eek'],
  },
  attributes: { health: 10, timeoutMilliseconds: 7111 },
  // He is hit where these boxes say, which is not always where he is drawn.
  poses: {
    WalkFeetTogether: {
      frames: [{ picture: 'walk-foot-passing', offsetX: -1 }],
      hurt: { near: 14, far: 32, floor: 76, ceiling: 116 },
      bearing: 6,
    },
    WalkLongStride: {
      bearing: -4,
      frames: [{ picture: 'walk-heel-lift', offsetX: -1 }],
      hurt: { near: 8, far: 26, floor: 74, ceiling: 122 },
    },
    WalkFrontFootRaised: {
      bearing: -2,
      frames: [{ picture: 'walk-heel-down', offsetX: -1 }],
      hurt: { near: 20, far: 34, floor: 28, ceiling: 78 },
    },
    OpenCoatToDrop: {
      frames: ['open-coat-flare'],
      hurt: { near: 6, far: 22, floor: 28, ceiling: 72 },
    },
  },
  reactions: {
    stance: 'WalkFeetTogether',
    walkSecond: 'WalkLongStride',
    walkThird: 'WalkFrontFootRaised',
    openCoat: 'OpenCoatToDrop',
  },
  pictureOptions: { common: { anchor: 48 } },
  enters: {
    right: { entry: enterFacingLeftAt(ENTER_FROM_RIGHT_X - ENTRY_NEARER_UNITS) },
  },
  companions: [bomb, flyingHeart],
  unit: () => shortyUnit,
});
