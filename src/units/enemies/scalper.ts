import type { UnitFactory } from '../unit.js';
import { enemyUnit } from './enemy.js';
import { UnitKind } from '../kinds.js';
import { UnitSize } from '../unit-size.js';
import { CenterBand, ENTER_FROM_RIGHT_X } from '../../geometry.js';
import { Facing } from '../facing.js';
import { Interruption, type UnitState } from '../state.js';
import { type ActionSelection, SpawnBehavior, type Starts } from '../action.js';
import { Impact } from '../impact.js';
import { companion, enemy } from '../declaration.js';
import { ENTER_FROM_LEFT, enterFacingLeftAt } from '../entry.js';
import { Band, body, Span } from '../shared/bodies.js';
import { step } from '../shared/frames.js';
import { poseSheet } from '../shared/pose-sheet.js';
import type { UnitSequence } from '../unit-script.js';

// The hurt box of a pose numbered 128 or more is the box of the player's pose 128 lower: the
// original doubles the number in one byte before indexing the table, and the game really hits
// these poses by that box. Each such pose below states that box as its own.

const sheet = poseSheet(
  'scalper',
  {
    WalkUpright: { hurt: { near: 14, far: 32, floor: 76, ceiling: 116 }, bearing: 4 },
    WalkWide: { hurt: { near: 8, far: 26, floor: 74, ceiling: 122 } },
    WalkForward: { hurt: { near: 20, far: 34, floor: 28, ceiling: 78 } },
    OpenCoat: { hurt: { near: 6, far: 22, floor: 28, ceiling: 72 } },
  },
  { stance: 'WalkUpright', walkSecond: 'WalkWide', walkThird: 'WalkForward', openCoat: 'OpenCoat' },
  { common: { anchor: 48 } },
);

const invisibleSheet = poseSheet(
  'invisible-scalper',
  {
    WalkUpright: {
      anchor: 48,
      hurt: body(Span.broad, Band.standing),
      picture: null,
    },
    WalkWide: {
      anchor: 48,
      hurt: body(Span.broad, Band.standing),
      picture: null,
    },
    WalkForward: {
      anchor: 48,
      hurt: body(Span.broad, Band.standing),
      picture: null,
    },
    OpenCoat: {
      anchor: 48,
      hurt: body(Span.broad, Band.standing),
      picture: null,
    },
  },
  { stance: 'WalkUpright', walkSecond: 'WalkWide', walkThird: 'WalkForward', openCoat: 'OpenCoat' },
);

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
const scalperUnit: UnitFactory = (game, state) => {
  const base = enemyUnit(game, state);

  const starts: Starts = {
    [SpawnBehavior.Default]: () => actor.patrol(),
    [SpawnBehavior.Patrol]: () => actor.patrol(),
  };
  const originalTakePartner = base.takePartner;
  const originalAnswerToImpact = base.answerToImpact;
  const actor = Object.assign(base, {
    starts,

    answerToImpact(impact: Impact): ActionSelection | undefined {
      switch (impact) {
        case Impact.Knockdown:
          return actor.select(() => actor.patrol(), 'impact:Knockdown', {
            facingOnRefresh: Facing.Left,
          });
        default:
          return originalAnswerToImpact(impact);
      }
    },

    *whenTimedOut(): UnitSequence {
      yield* actor.patrol();
    },

    watchForPlayer(): void {
      actor.react('always', () => actor.playerEncounterTriggered(), {
        create: () => actor.playerEncounter(),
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
        kind: UnitKind.Bomb,
        behavior: SpawnBehavior.Bomb,
        xOffset: 34,
        yOffset: -1,
        inheritFacing: true,
      });
    },

    launchHeart(): boolean {
      return actor.launch({
        kind: UnitKind.FlyingHeart,
        behavior: SpawnBehavior.Collectable,
        xOffset: 34,
        yOffset: -11,
        inheritFacing: true,
      });
    },

    *walk(): UnitSequence {
      yield actor.presentFrame(step('stance', { milliseconds: 111, speed: 3 }));
      yield actor.presentFrame(step('walkSecond', { milliseconds: 111 }));
      yield actor.presentFrame(step('walkThird', { milliseconds: 111 }));
    },

    *run(): UnitSequence {
      yield actor.presentFrame(step('stance', { speed: 6 }));
      yield actor.presentFrame(step('walkSecond'));
      yield actor.presentFrame(step('walkThird'));
    },

    /**
     * RULE (pinned by tests/scalper-link.test.mjs): the link and a scalper's encounter count
     * share one value, so linking a scalper to anyone but the player leaves
     * it as having had an encounter (a bomb's blast, for one), and linking it to the player
     * clears it. Every writer of a link goes through here. (The count itself is a yes or no here: play
     * cannot count to 256.)
     */
    takePartner(other: UnitState): void {
      originalTakePartner(other);
      actor.hadEncounter = other !== actor.game.units.player;
    },

    /**
     * Whether he has met the player. The spawn links him to the player before anything reads it, so it
     * belongs to the unit.
     */
    hadEncounter: false,

    /** Forgets the encounter and says whether there had been one near the player. */
    forgetEncounter(): boolean {
      const hadEncounter = actor.hadEncounter;

      actor.takePartner(actor.game.units.player);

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
      actor.takePartner(actor.game.units.player);

      if (actor.game.units.player.seen.projectedX >= CenterBand.divide) {
        actor.state.x = RIGHT_ENTRY_X;
      }
    },
  });

  return actor;
};

/** He enters this far nearer the street than the usual entry from the right. */
const ENTRY_NEARER_UNITS = 40;

/** The ticket scalper, and the one nobody sees, who drops a bomb or a heart all the same. */
export const scalper = enemy({
  name: UnitKind.Scalper,
  attributes: { health: 10, timeoutMilliseconds: 7111 },
  poses: sheet,
  enters: {
    right: { entry: enterFacingLeftAt(ENTER_FROM_RIGHT_X - ENTRY_NEARER_UNITS) },
  },
  companions: [
    companion({
      name: UnitKind.InvisibleScalper,
      attributes: { size: UnitSize.Ordinary },
      poses: invisibleSheet,
      entry: ENTER_FROM_LEFT,
      unit: () => scalperUnit,
    }),
  ],
  unit: () => scalperUnit,
});
