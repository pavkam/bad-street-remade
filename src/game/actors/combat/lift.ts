import { ActorSize } from '../../playfield/actor-size.js';
import { Interruption } from '../../playfield/slots.js';
import type { ActorSequence } from '../actor.js';
import type { CombatantActor } from '../combatant.js';
import { sheet as playerSheet } from '../player/poses.js';
import { step } from '../shared/frames.js';
import { holdUntilLetGo } from './held-strike.js';
import { type BlowPrice, payBlow } from './knockback.js';
import { struggleFree } from './transform.js';

const player = playerSheet.poses;

const SLAM: BlowPrice = { stamina: 2, score: 425 };
const SLAM_SHIFT = 21;
/** The slammed actor lies on its head for this many rounds of four frames. */
const SLAM_CYCLES = 12;

/** The lifted actor is thrown down: the slam costs it health and scores for the attacker. */
function* slamDown(actor: CombatantActor): ActorSequence {
  actor.nudge(SLAM_SHIFT);
  yield actor.presentFrame(step('flinch', { shift: -31 }));
  actor.stopReaction('always');
  payBlow(actor, SLAM);

  const slamCycles = actor.countedPasses(SLAM_CYCLES);

  do {
    yield actor.presentFrame(step('head', { hold: 4 }));
  } while (slamCycles.another());

  actor.changeSize('previous');
}

/** The victim is lifted and slammed; one that is too heavy breaks free instead. */
export function* heldLiftReaction(actor: CombatantActor): ActorSequence {
  actor.react('always', () => !actor.partnerCommandMatches(), {
    create: () => finishLiftReaction(actor),
  });
  actor.face('attacker');
  actor.alignPartnerAnchor(player.Ready);
  yield actor.presentFrame(step('recoil', { ground: true }));

  if (actor.changeSize({ size: ActorSize.Tall })) {
    actor.react('always', () => !actor.partnerCommandMatches(), {
      create: () => restoreLiftAsset(actor),
    });
    yield* actor.playSteps([
      { frame: step('recoil', { hold: 2, shift: 12 }), shiftBefore: -16 },
      { frame: step('recoil', { hold: 2, shift: 29 }), shiftBefore: -32 },
      { frame: step('recoil', { hold: 2 }) },
      { frame: step('recoil', { hold: 2, shift: -9 }), shiftBefore: 10 },
    ]);

    if (actor.tooHeavyToLift) {
      actor.endHeldStrikeSound();

      if (actor.changeSize('previous')) {
        yield* struggleFree(actor);

        return;
      }
    } else {
      yield* slamDown(actor);
    }
  }

  yield* finishLiftReaction(actor);
}

export function* restoreLiftAsset(actor: CombatantActor): ActorSequence {
  actor.changeSize('previous');
  yield* finishLiftReaction(actor);
}

export function* finishLiftReaction(actor: CombatantActor): ActorSequence {
  yield actor.presentFrame(step('walkSecond', { ground: true }));
  yield actor.refresh();
}

/** What each round of blows costs and scores. */
const COMBO: BlowPrice = { stamina: 1, score: 25 };
/** A round pulls the victim in and pushes it back this many times. */
const COMBO_CYCLES = 4;
const COMBO_SHIFT = 13;

export function* heldComboReaction(actor: CombatantActor): ActorSequence {
  for (;;) {
    holdUntilLetGo(actor, () => finishComboReaction(actor));
    actor.face('attacker');
    payBlow(actor, COMBO);

    do {
      actor.nudge(COMBO_SHIFT);
      actor.alignPartnerAnchor(player.Ready);
      yield actor.presentFrame(step('recoil', { hold: 2, ground: true }));
      actor.nudge(-COMBO_SHIFT);
      yield actor.presentFrame(step('reel', { hold: 2 }));
    } while (actor.carriedCountLeft(COMBO_CYCLES) || actor.isStaminaDepleted());
  }
}

export function* finishComboReaction(actor: CombatantActor): ActorSequence {
  actor.setInterruption(Interruption.ByAnything);
  yield actor.refresh();
}
