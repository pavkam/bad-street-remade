import { ActorKind } from './kinds.js';
import { ActorSize } from '../playfield/actor-size.js';
import { Interruption } from '../playfield/slots.js';
import { SoundCueId } from '../audio/sound-cues.js';
import type { PlayerName } from '../players.js';
import { type ActionSelection, SpawnBehavior } from './action.js';
import type { ActorFrame, ActorSequence, Starts } from './actor.js';
import { fourFrameExit } from './combat/locomotion.js';
import { CombatantActor } from './combatant.js';
import { companion, enemy } from './enemy.js';
import { ProjectileActor } from './props/projectile-actor.js';
import { moves as projectileMoves } from './props/projectile-moves.js';
import { UNTOUCHABLE } from './shared/bodies.js';
import { ReactionSize } from './shared/combat-moves.js';
import { step } from './shared/frames.js';
import { poseSheet } from './shared/pose-sheet.js';

const sheet = poseSheet(
  'granny',
  {
    WalkWide: { hurt: { near: 16, far: 36, floor: 10, ceiling: 64 }, bearing: 8 },
    WalkUpright: { hurt: { near: 18, far: 36, floor: 10, ceiling: 64 }, bearing: 12 },
    StepForward: {
      anchor: 48,
      hurt: { near: 16, far: 36, floor: 10, ceiling: 64 },
      bearing: 8,
      picture: 'WalkWide',
    },
    FeetTogether: {
      anchor: 48,
      hurt: { near: 18, far: 36, floor: 10, ceiling: 64 },
      bearing: 12,
      picture: 'WalkUpright',
    },
    LeanForward: { anchor: 40, hurt: { near: 14, far: 38, floor: 10, ceiling: 64 }, bearing: 8 },
    Grounded: { hurt: { near: 26, far: 40, floor: 10, ceiling: 40 } },
    Seated: { hurt: { near: 26, far: 40, floor: 10, ceiling: 50 } },
    PurseRaised: { hurt: { near: 34, far: 48, floor: 10, ceiling: 64 }, bearing: 8 },
    Head: { hurt: { near: 0, far: 0, floor: 0, ceiling: 0 }, bearing: 14 },
    PurseDrawn: { hurt: { near: 34, far: 48, floor: 10, ceiling: 64 } },
    Hidden: {
      anchor: 48,
      hurt: { near: 34, far: 48, floor: 0, ceiling: 0 },
      picture: null,
    },
  },
  {
    stance: 'WalkWide',
    walkSecond: 'WalkUpright',
    walkThird: 'StepForward',
    walkFourth: 'FeetTogether',
    recoil: 'LeanForward',
    grounded: 'Grounded',
    reel: 'Seated',
    head: 'Head',
    flinch: 'PurseDrawn',
  },
  { common: { anchor: 48 } },
);

const purseSheet = poseSheet(
  'granny-purse',
  {
    Purse: { anchor: 24, hurt: UNTOUCHABLE, bottomInset: 16 },
    // The original reached these two pictures by the karate hands' pose numbers (verified by the pins).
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
  { thrownFirst: 'Purse', thrownSecond: 'BlastDiagonal', fuseBlast: 'BlastHorizontal' },
);
const { poses } = sheet;

/** Laps she patrols, in all. */
const PATROL_LAPS = 6;
/** In percent: of two rolls in a row the first must land and the second must not, and she shows off her purse. */
const SHOW_OFF_PERCENT = 1;
const FAST_SHAKES = 3;
const HOVERS = 12;
const TURNS = 3;

/** She shakes the purse, holding each of its two poses for `hold` frames: the fewer, the faster. */
function shake({ hold }: { readonly hold: number }): readonly ActorFrame[] {
  return [step(poses.PurseDrawn, { hold }), step(poses.PurseRaised, { hold })];
}

/** The purse lifts her off the ground, faster and faster sideways. */
const LIFT = [
  step(poses.PurseDrawn, { shift: 5 }),
  step(poses.PurseRaised, { shift: 5 }),
  step(poses.PurseDrawn, { shift: 5 }),
  step(poses.PurseRaised, { shift: 5 }),
  step(poses.PurseDrawn, { shift: 5, speed: 1.5 }),
  step(poses.PurseRaised, { shift: 5, speed: 3 }),
  step(poses.PurseDrawn, { shift: 5, speed: 6 }),
] as const;

/** She comes down again, slower and slower sideways. */
const DESCENT = [
  step(poses.PurseRaised, { shift: -5, speed: 3 }),
  step(poses.PurseDrawn, { shift: -5, speed: 1.5 }),
  step(poses.PurseRaised, { shift: -5, stop: true }),
  step(poses.PurseDrawn, { shift: -5 }),
  step(poses.PurseRaised, { shift: -5 }),
  step(poses.PurseDrawn, { shift: -5 }),
  step(poses.PurseRaised, { shift: -5 }),
] as const;

/** Patrols with her purse. The more the player has hit grannies, the likelier she turns and throws it. */
class GrannyActor extends CombatantActor {
  protected override readonly starts: Starts = {
    [SpawnBehavior.Default]: () => this.patrol(),
  };

  protected override *whenTimedOut(): ActorSequence {
    yield* fourFrameExit(this);
  }

  protected *patrol(): ActorSequence {
    this.face('partner');
    yield* this.walk();
    yield* this.walk();
    this.face('partner-bearing');
    this.setPurseChanceForAllGrannies();

    do {
      yield* this.rewardCheck();

      if (this.chance(this.throwChancePercent)) {
        if (!this.isBeyondEntryLimit()) {
          yield* this.turn();
          yield* this.projectileAttack();
        }

        yield this.refresh();

        return;
      }

      yield* this.walk();
    } while (this.carriedCountLeft(PATROL_LAPS));

    yield this.refresh();
  }

  protected *walk(): ActorSequence {
    yield this.presentFrame(step(poses.WalkWide, { hold: 2, speed: 3 }));
    yield this.presentFrame(step(poses.WalkUpright, { hold: 2 }));
  }

  /** A bubble says that the player has earned more of her purse; otherwise she may show it off. */
  protected *rewardCheck(): ActorSequence {
    if (this.recordBonusProgress()) {
      this.say(SpawnBehavior.Default);

      return;
    }

    if (!this.chance(SHOW_OFF_PERCENT) || this.chance(SHOW_OFF_PERCENT)) {
      return;
    }

    yield* this.showOff();
  }

  private say(bubble: SpawnBehavior): void {
    this.launch({
      kind: ActorKind.SpeechBubble,
      behavior: bubble,
      xOffset: 0,
      yOffset: -1,
      inheritFacing: false,
    });
  }

  /** She shakes the purse, faster and faster, and may rise from the ground, until she walks on. */
  private *showOff(): ActorSequence {
    this.face('partner');
    yield this.presentFrame(step(poses.PurseDrawn, { hold: 4, stop: true }));
    yield this.presentFrame(step(poses.PurseRaised, { hold: 4 }));

    if (!this.isBeyondEntryLimit()) {
      this.say(SpawnBehavior.ExclamationBubble);
    }

    yield* this.presentFrames(shake({ hold: 3 }));
    yield* this.presentFrames(shake({ hold: 2 }));

    do {
      yield* this.presentFrames(shake({ hold: 1 }));
    } while (this.carriedCountLeft(FAST_SHAKES));

    this.setInterruption(Interruption.ByNothing);

    if (this.changeSize(ReactionSize.Narrow)) {
      yield* this.liftOff();
    }

    this.setInterruption(Interruption.ByAnything);
    yield this.presentFrame(step(poses.WalkWide, { hold: 4 }));
    yield* this.presentFrames(shake({ hold: 2 }));
    yield* this.presentFrames(shake({ hold: 3 }));
    yield* this.presentFrames(shake({ hold: 4 }));
  }

  private *liftOff(): ActorSequence {
    yield* this.presentFrames(LIFT);

    do {
      yield this.presentFrame(step(poses.PurseRaised));
      yield this.presentFrame(step(poses.PurseDrawn));
    } while (this.carriedCountLeft(HOVERS));

    yield* this.presentFrames(DESCENT);

    this.changeSize('previous');
  }

  protected *turn(): ActorSequence {
    yield this.presentFrame(step(poses.PurseDrawn, { stop: true }));
    yield this.presentFrame(step(poses.PurseRaised, { hold: 2 }));

    do {
      this.sound(SoundCueId.GrannyTurn);
      this.face('partner');
      yield* this.presentFrames(shake({ hold: 2 }));
    } while (this.carriedCountLeft(TURNS));
  }

  protected *projectileAttack(): ActorSequence {
    yield this.presentFrame(step(poses.PurseDrawn));

    const thrown = this.launch({
      kind: ActorKind.GrannyPurse,
      behavior: SpawnBehavior.Default,
      xOffset: 10,
      yOffset: 45,
      inheritFacing: true,
    });

    if (thrown) {
      this.sound(SoundCueId.GrannyProjectile);
      this.spendBonusProgress();
    }

    yield this.presentFrame(step(poses.PurseDrawn));
  }

  /** The chance every granny rolls against (see `SharedValues`). */
  get throwChancePercent(): number {
    return this.game.shared.throwChancePercent;
  }

  /**
   * The chance of throwing the purse grows with the bonus counter, one step per four counts. It is
   * one chance for all grannies, as in the original: the one to start her patrol last sets it, and
   * every granny rolls against it (tests/granny-shared-chance.test.mjs).
   */
  setPurseChanceForAllGrannies(): void {
    this.game.shared.throwChancePercent = purseThrowChancePercent(this.game.purse.chanceSteps);
  }

  /**
   * The bonus counter is capped at the maximum bonus (27) where it grows and floored at 0 where it
   * is spent. Remembers it and says whether it grew since the last look.
   */
  private recordBonusProgress(): boolean {
    return this.game.purse.noteGrowth();
  }

  /** Throwing the purse spends two counts of the bonus counter, down to zero. */
  private spendBonusProgress(): void {
    this.game.purse.spend();
  }
}

/** The purse a granny throws: it flies straight until it hits the player or leaves the screen. */
class GrannyPurseActor extends ProjectileActor {
  override initialBehavior(): ActionSelection {
    return this.flyFromStart(projectileMoves.travelingImpact);
  }
}

/**
 * The chance, in percent, that a granny leaves the patrol, turns and throws her purse each time
 * she looks, by the player's bonus counter divided by four (the counter grows as the player hits
 * grannies). The chance is not monotonic: step 0 is never, step 6 is nearly always, and steps 19 to
 * 21 are always. Chances come in half percents because the draw has 200 values (see
 * `Actor.chance`). Provenance: the original's table of thresholds, each one 200 minus twice the
 * chance here (those of 200 and more, which can never be reached, are 0 here).
 */
/* eslint-disable @typescript-eslint/no-magic-numbers -- the original's table, one chance per step */
const PURSE_THROW_CHANCE_PERCENT = [
  0, 25, 40, 50, 70, 95, 99.5, 44.5, 0, 54, 0, 54, 51, 1, 62, 53.5, 46.5, 41.5, 28.5, 100, 100, 100,
  0, 54, 46.5,
] as const;
/* eslint-enable @typescript-eslint/no-magic-numbers */

export function purseThrowChancePercent(bonusStep: number): number {
  const percent = PURSE_THROW_CHANCE_PERCENT[bonusStep];

  if (percent === undefined) {
    throw new RangeError(`Missing data at index ${String(bonusStep)}`);
  }

  return percent;
}

/** The bonus counter grows to this many counts and no further. */
const MAXIMUM_PROGRESS = 27;
/** Every interaction with a granny adds this many counts. */
const INTERACTION_COUNTS = 3;
/** Throwing a purse spends this many counts. */
const PURSE_COST = 2;
/** The chance of throwing a purse grows one step for this many counts (a shift by two). */
const CHANCE_STEP_SHIFT = 2;

/** One player's progress towards a granny's purse. */
interface PurseCount {
  /** How much the player has interacted with grannies, less what thrown purses spent. */
  progress: number;
  /** What the progress was when the granny last looked, to tell whether it has grown since. */
  lastSeen: number;
}

/**
 * How close each player is to a granny throwing a purse. The original keeps these two counters in
 * the player's record, so each player has their own and they change hands with the turn; they are
 * the grannies' state, so they live here. Whoever's turn it is, is the player the actors see.
 */
export class PurseBonus {
  private readonly counts: [PurseCount, PurseCount] = [
    { progress: 0, lastSeen: 0 },
    { progress: 0, lastSeen: 0 },
  ];

  constructor(private readonly turn: () => PlayerName | undefined) {}

  /** The counts of one player; before a game starts (the demo) they are the first player's. */
  of(player: PlayerName | undefined): PurseCount {
    return this.counts[player === 'second' ? 1 : 0];
  }

  /** The counts of the player whose turn it is. */
  get current(): PurseCount {
    return this.of(this.turn());
  }

  /** A new session starts every player from nothing. */
  reset(): void {
    for (const count of this.counts) {
      count.progress = 0;
      count.lastSeen = 0;
    }
  }

  /** An interaction with a granny: the counter grows, capped at the maximum. */
  grow(): void {
    const count = this.current;

    count.progress = Math.min(count.progress + INTERACTION_COUNTS, MAXIMUM_PROGRESS);
  }

  /** Throwing the purse spends counts, down to zero. */
  spend(): void {
    const count = this.current;

    count.progress = Math.max(0, count.progress - PURSE_COST);
  }

  /** The chance of throwing the purse grows with the counter, one step per four counts. */
  get chanceSteps(): number {
    return this.current.progress >>> CHANCE_STEP_SHIFT;
  }

  /** Remembers the progress and says whether it grew since the last look. */
  noteGrowth(): boolean {
    const count = this.current;
    const previous = count.lastSeen;

    count.lastSeen = count.progress;

    return previous < count.progress;
  }
}

/** The granny: she walks at the player and swings her purse, which she also throws. */
export const granny = enemy({
  name: ActorKind.Granny,
  size: ActorSize.Ordinary,
  poses: sheet,
  // The original has two entries that differ in side, health (4 and 3) and timeout (15 and 20).
  enters: {
    right: { health: 4, timeoutFrames: 240 },
    left: { health: 3, timeoutFrames: 320 },
  },
  companions: [
    companion({
      name: ActorKind.GrannyPurse,
      size: ActorSize.Prop,
      poses: purseSheet,
      health: 3,
      actor: () => GrannyPurseActor,
    }),
  ],
  actor: () => GrannyActor,
});
