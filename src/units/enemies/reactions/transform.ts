import { isLinkedAttackerIdle, isLinkedAttackOver } from '../../hold.js';
import type { Fighter } from '../fighter.js';
import { Facing } from '../../facing.js';
import { type Standing, UnitSize } from '../../unit-size.js';
import { Contact } from '../index.js';
import { fightCloudSheet } from '../../shared/fight-cloud.js';
import { step } from '../../shared/frames.js';
import type { UnitSequence } from '../../unit-script.js';

const { LimbOutLeft, LimbOutBelow, LimbOutRight, LimbOutAbove } = fightCloudSheet.poses;

/** How far the victim is pulled in as the player leans back, as it is thrown, and along with the cloud. */
const PULL_SHIFT = -25;
const THROW_SHIFT = -40;
const CLOUD_SHIFT = 50;

/** Gives back `standing`, the size and place the transformation replaced; a unit with no room for it leaves. */
export function* restoreTransformedAsset(unit: Fighter, standing: Standing): UnitSequence {
  if (!unit.changeSize({ size: standing.size, prefer: standing.place })) {
    yield unit.remove();
  } else {
    yield unit.presentFrame(step('stance', { ground: true, stop: true }));
    yield unit.refresh();
  }
}

/** The victim breaks free of a lift or a transformation: the player is turned, then the unit recovers. */
export function* struggleFree(unit: Fighter): UnitSequence {
  unit.setPlayerAttackerHeading();
  unit.game.camera.requestShake();

  yield unit.presentFrame(step('recoil'));
  yield unit.presentFrame(step('reel'));
  yield unit.presentFrame(step('recoil', { milliseconds: 111 }));
  yield unit.presentFrame(step('reel', { milliseconds: 111 }));
  yield unit.presentFrame(step('recoil', { milliseconds: 167 }));
  yield unit.refresh();
}

/** The victim spins in the fight cloud, hurt and scoring on each round, until a reaction ends the move. */
function* spinInFightCloud(unit: Fighter): UnitSequence {
  for (;;) {
    unit.payBlow(unit.game.rules.blows.cloudRound);

    do {
      yield unit.presentFrame(step(LimbOutLeft, { milliseconds: 111 }));
      yield unit.presentFrame(step(LimbOutBelow, { milliseconds: 111 }));
      yield unit.presentFrame(step(LimbOutRight, { milliseconds: 111 }));
      yield unit.presentFrame(step(LimbOutAbove, { milliseconds: 111 }));
    } while (unit.isStaminaDepleted());
  }
}

/** A victim too heavy to take into the fight cloud: it lands, or breaks free of the attacker, and the hit is over. */
function* heavyThrown(unit: Fighter): UnitSequence {
  unit.endHeldStrikeSound();

  if (!unit.changeSize('previous')) {
    yield unit.presentFrame(step('walkSecond', { ground: true }));
    yield unit.refresh();

    return;
  }

  yield* struggleFree(unit);
}

/** The fight cloud variant is free: the unit goes into the cloud, hands recovery to the idle check and spins. */
function* enterFightCloud(unit: Fighter, untransformed: Standing): UnitSequence {
  // The fight cloud is shifted along when the player faces left.
  if (unit.game.play.player.facing === Facing.Left) {
    unit.nudge(CLOUD_SHIFT);
  }

  unit.whenHoldEnds({
    ends: isLinkedAttackOver,
    movedOn: isLinkedAttackerIdle,
    finish: () => leaveTransformedHit(unit, untransformed),
    recover: () => restoreTransformedAsset(unit, untransformed),
  });
  unit.nudge(THROW_SHIFT);
  yield unit.presentFrame(step(LimbOutLeft, { shift: 8 }));

  yield* spinInFightCloud(unit);
}

/** The size and place the unit held before its last change of size. */
function heldBefore(unit: Fighter): Standing {
  const { previousStanding } = unit.state;

  if (previousStanding === undefined) {
    throw new RangeError('The unit held no size before the change');
  }

  return previousStanding;
}

export function* transformedHitReaction(unit: Fighter): UnitSequence {
  unit.face('attacker');
  yield unit.presentFrame(step('recoil'));
  unit.alignPartnerAnchor(Contact.upright);
  // The player leans back in this same turn: a turn later, his hands would let go of the victim.
  unit.nudge(PULL_SHIFT);
  yield unit.presentFrame(step('recoil', { ground: true }));
  yield unit.presentFrame(step('recoil'));

  if (unit.changeSize({ size: UnitSize.Tall })) {
    // The transformation keeps the size and place the unit had before it, to return to when the interruption
    // ends: only the transformation's own moves restore it, so they carry it.
    const untransformed = heldBefore(unit);

    unit.nudge(THROW_SHIFT);
    yield unit.presentFrame(step('stance', { milliseconds: 111, shift: 31 }));

    if (unit.tooHeavyToLift()) {
      yield* heavyThrown(unit);

      return;
    }

    if (unit.changeSize({ size: UnitSize.Wide })) {
      yield* enterFightCloud(unit, untransformed);
    }

    yield* restoreTransformedAsset(unit, untransformed);

    return;
  }

  yield unit.presentFrame(step('stance', { ground: true, stop: true }));
  yield unit.refresh();
}

function* leaveTransformedHit(unit: Fighter, untransformed: Standing): UnitSequence {
  unit.leaveAtScreenEdge(() => restoreTransformedAsset(unit, untransformed));

  for (;;) {
    yield unit.presentFrame(step(LimbOutLeft, { unitsPerSecond: 810 }));
    yield unit.presentFrame(step(LimbOutBelow));
    yield unit.presentFrame(step(LimbOutRight));
    yield unit.presentFrame(step(LimbOutAbove));
  }
}
