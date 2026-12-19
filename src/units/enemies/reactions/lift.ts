import { UnitSize } from '../../unit-size.js';
import { Interruption } from '../../state.js';
import type { Fighter } from '../fighter.js';
import { sheet as playerSheet } from '../../player/poses.js';
import { step } from '../../shared/frames.js';
import { holdUntilLetGo } from './held-strike.js';
import { struggleFree } from './transform.js';
import type { UnitSequence } from '../../unit-script.js';

const player = playerSheet.poses;

const SLAM_SHIFT = 21;
/** The slammed unit lies on its head for this many rounds of four frames. */
const SLAM_CYCLES = 12;

/** The lifted unit is thrown down: the slam costs it health and scores for the attacker. */
function* slamDown(unit: Fighter): UnitSequence {
  unit.nudge(SLAM_SHIFT);
  yield unit.presentFrame(step('flinch', { shift: -31 }));
  unit.stopReaction('always');
  unit.payBlow(unit.game.rules.blows.slam);

  const slamCycles = unit.countedPasses(SLAM_CYCLES);

  do {
    yield unit.presentFrame(step('head', { milliseconds: 222 }));
  } while (slamCycles.another());

  unit.changeSize('previous');
}

/** The victim is lifted and slammed; one that is too heavy breaks free instead. */
export function* heldLiftReaction(unit: Fighter): UnitSequence {
  unit.react('always', () => !unit.partnerCommandMatches(), {
    create: () => finishLiftReaction(unit),
  });
  unit.face('attacker');
  unit.alignPartnerAnchor(player.Ready);
  yield unit.presentFrame(step('recoil', { ground: true }));

  if (unit.changeSize({ size: UnitSize.Tall })) {
    unit.react('always', () => !unit.partnerCommandMatches(), {
      create: () => restoreLiftAsset(unit),
    });
    yield* unit.playSteps([
      { frame: step('recoil', { milliseconds: 111, shift: 12 }), shiftBefore: -16 },
      { frame: step('recoil', { milliseconds: 111, shift: 29 }), shiftBefore: -32 },
      { frame: step('recoil', { milliseconds: 111 }) },
      { frame: step('recoil', { milliseconds: 111, shift: -9 }), shiftBefore: 10 },
    ]);

    if (unit.tooHeavyToLift()) {
      unit.endHeldStrikeSound();

      if (unit.changeSize('previous')) {
        yield* struggleFree(unit);

        return;
      }
    } else {
      yield* slamDown(unit);
    }
  }

  yield* finishLiftReaction(unit);
}

export function* restoreLiftAsset(unit: Fighter): UnitSequence {
  unit.changeSize('previous');
  yield* finishLiftReaction(unit);
}

export function* finishLiftReaction(unit: Fighter): UnitSequence {
  yield unit.presentFrame(step('walkSecond', { ground: true }));
  yield unit.refresh();
}

/** A round pulls the victim in and pushes it back this many times. */
const COMBO_CYCLES = 4;
const COMBO_SHIFT = 13;

export function* heldComboReaction(unit: Fighter): UnitSequence {
  for (;;) {
    holdUntilLetGo(unit, () => finishComboReaction(unit));
    unit.face('attacker');
    unit.payBlow(unit.game.rules.blows.combination);

    do {
      unit.nudge(COMBO_SHIFT);
      unit.alignPartnerAnchor(player.Ready);
      yield unit.presentFrame(step('recoil', { milliseconds: 111, ground: true }));
      unit.nudge(-COMBO_SHIFT);
      yield unit.presentFrame(step('reel', { milliseconds: 111 }));
    } while (unit.carriedCountLeft(COMBO_CYCLES) || unit.isStaminaDepleted());
  }
}

export function* finishComboReaction(unit: Fighter): UnitSequence {
  unit.setInterruption(Interruption.ByAnything);
  yield unit.refresh();
}
