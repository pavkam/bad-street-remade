import { ANIMATION_CONTENT as grannyContent } from '../../data/actor-animations/granny.js';
import { REWARD_OPERANDS } from '../../data/entity-rules.js';
import { requiredAt } from '../encoding.js';
import { ActionMode, Facing } from '../game-rules.js';
import { type ActionSelection, SpawnBehavior } from './action.js';
import type { ActorSequence } from './actor.js';
import { CombatantActor } from './combatant.js';
import { ACTOR_RULES } from './rule-values.js';

/** Owns its behavior methods and mutable action context. */
export class GrannyActor extends CombatantActor {
  override initialBehavior(mode: SpawnBehavior): ActionSelection {
    switch (mode) {
      case SpawnBehavior.Default:
        return this.select(this.grannyPatrol.bind(this), 'spawn:default');
      default:
        throw new Error(`Unsupported initial behavior: ${mode}`);
    }
  }

  protected override timeoutResponse(): ActionSelection {
    return this.select(this.fourFrameExit.bind(this), 'timeout', {
      allowsLinkedFollowup: false,
      facingOnRefresh: Facing.Left,
    });
  }

  protected *grannyPatrol(): ActorSequence {
    this.face('linked');
    yield* this.grannyWalk();
    yield* this.grannyWalk();
    this.face('linked-bearing');
    this.selectRewardChance();

    cycle1: for (;;) {
      yield* this.grannyRewardCheck();

      if (this.randomAtLeast(this.rewardThreshold)) {
        phase2: {
          if (this.compareEntityXWithWrapDependentLimit().below) {
            break phase2;
          } else {
            yield* this.grannyTurn();
            yield* this.grannyProjectileAttack();
            break phase2;
          }
        }

        yield this.refresh();

        return;
      }

      yield* this.grannyWalk();

      if (this.repeat(grannyContent.grannyPatrol.repeatCounts[0])) {
        continue cycle1;
      } else {
        yield this.refresh();

        return;
      }
    }
  }

  protected *grannyRewardCheck(): ActorSequence {
    if (this.recordBonusProgress().increased) {
      this.spawn(grannyContent.grannyRewardCheck.spawns[0]);
    } else {
      phase1: {
        if (this.randomAtLeast(grannyContent.grannyRewardCheck.randomThresholds[0])) {
          if (this.randomAtLeast(grannyContent.grannyRewardCheck.randomThresholds[0])) {
            break phase1;
          } else {
            this.face('linked');
            yield this.presentFrame(grannyContent.grannyRewardCheck.frames[0]);
            yield this.presentFrame(grannyContent.grannyRewardCheck.frames[1]);
            phase2: {
              if (this.compareEntityXWithWrapDependentLimit().below) {
                break phase2;
              } else {
                this.spawn(grannyContent.grannyRewardCheck.spawns[1]);
                break phase2;
              }
            }

            yield this.presentFrame(grannyContent.grannyRewardCheck.frames[2]);
            yield this.presentFrame(grannyContent.grannyRewardCheck.frames[3]);
            yield this.presentFrame(grannyContent.grannyRewardCheck.frames[4]);
            yield this.presentFrame(grannyContent.grannyRewardCheck.frames[5]);

            cycle3: for (;;) {
              yield this.presentFrame(grannyContent.grannyRewardCheck.frames[6]);
              yield this.presentFrame(grannyContent.grannyRewardCheck.frames[7]);

              if (this.repeat(grannyContent.grannyRewardCheck.repeatCounts[0])) {
                continue cycle3;
              } else {
                this.state.actionMode = ActionMode.Locked;
                phase4: {
                  if (!this.replaceAsset(grannyContent.grannyRewardCheck.variants[0])) {
                    break phase4;
                  } else {
                    yield this.presentFrame(grannyContent.grannyRewardCheck.frames[8]);
                    yield this.presentFrame(grannyContent.grannyRewardCheck.frames[9]);
                    yield this.presentFrame(grannyContent.grannyRewardCheck.frames[10]);
                    yield this.presentFrame(grannyContent.grannyRewardCheck.frames[11]);
                    yield this.presentFrame(grannyContent.grannyRewardCheck.frames[12]);
                    yield this.presentFrame(grannyContent.grannyRewardCheck.frames[13]);
                    yield this.presentFrame(grannyContent.grannyRewardCheck.frames[14]);

                    cycle5: for (;;) {
                      yield this.presentFrame(grannyContent.grannyRewardCheck.frames[15]);
                      yield this.presentFrame(grannyContent.grannyRewardCheck.frames[16]);

                      if (this.repeat(grannyContent.grannyRewardCheck.repeatCounts[1])) {
                        continue cycle5;
                      } else {
                        yield this.presentFrame(grannyContent.grannyRewardCheck.frames[17]);
                        yield this.presentFrame(grannyContent.grannyRewardCheck.frames[18]);
                        yield this.presentFrame(grannyContent.grannyRewardCheck.frames[19]);
                        yield this.presentFrame(grannyContent.grannyRewardCheck.frames[20]);
                        yield this.presentFrame(grannyContent.grannyRewardCheck.frames[21]);
                        yield this.presentFrame(grannyContent.grannyRewardCheck.frames[22]);
                        yield this.presentFrame(grannyContent.grannyRewardCheck.frames[23]);
                        this.replaceAsset(grannyContent.grannyRewardCheck.variants[1]);
                        break phase4;
                      }
                    }
                  }
                }

                this.state.actionMode = ActionMode.Interruptible;
                yield this.presentFrame(grannyContent.grannyRewardCheck.frames[24]);
                yield this.presentFrame(grannyContent.grannyRewardCheck.frames[25]);
                yield this.presentFrame(grannyContent.grannyRewardCheck.frames[26]);
                yield this.presentFrame(grannyContent.grannyRewardCheck.frames[27]);
                yield this.presentFrame(grannyContent.grannyRewardCheck.frames[28]);
                yield this.presentFrame(grannyContent.grannyRewardCheck.frames[29]);
                yield this.presentFrame(grannyContent.grannyRewardCheck.frames[30]);

                return;
              }
            }
          }
        } else {
          break phase1;
        }
      }
    }
  }

  protected *grannyWalk(): ActorSequence {
    yield this.presentFrame(grannyContent.grannyWalk.frames[0]);
    yield this.presentFrame(grannyContent.grannyWalk.frames[1]);
  }

  protected *grannyTurn(): ActorSequence {
    yield this.presentFrame(grannyContent.grannyTurn.frames[0]);
    yield this.presentFrame(grannyContent.grannyTurn.frames[1]);

    cycle1: for (;;) {
      this.sound(grannyContent.grannyTurn.sounds[0]);
      this.face('linked');
      yield this.presentFrame(grannyContent.grannyTurn.frames[2]);
      yield this.presentFrame(grannyContent.grannyTurn.frames[3]);

      if (this.repeat(grannyContent.grannyTurn.repeatCounts[0])) {
        continue cycle1;
      } else {
        return;
      }
    }
  }

  protected *grannyProjectileAttack(): ActorSequence {
    yield this.presentFrame(grannyContent.grannyProjectileAttack.frames[0]);
    phase1: {
      if (!this.spawn(grannyContent.grannyProjectileAttack.spawns[0])) {
        break phase1;
      } else {
        this.sound(grannyContent.grannyProjectileAttack.sounds[0]);
        this.spendBonusProgress();
        break phase1;
      }
    }

    yield this.presentFrame(grannyContent.grannyProjectileAttack.frames[1]);
  }

  selectRewardChance(): {
    operand: number;
    secondBitSet: boolean;
  } {
    const value = this.game.session.active.bonusCounter;
    const operand = requiredAt(REWARD_OPERANDS, value >>> 2);

    this.game.entities.rewardThreshold = operand & ACTOR_RULES.byteMask;

    return { operand, secondBitSet: Boolean(value & 2) };
  }

  recordBonusProgress(): {
    previous: number;
    current: number;
    increased: boolean;
    equal: boolean;
  } {
    const previous = this.game.session.active.rewardCounter;
    const current = this.game.session.active.bonusCounter;

    this.game.session.active.rewardCounter = current & ACTOR_RULES.byteMask;

    return { previous, current, increased: previous < current, equal: previous === current };
  }

  spendBonusProgress(): {
    value: number;
    clamped: boolean;
  } {
    const previous = this.game.session.active.bonusCounter;
    const value = Math.max(0, previous - 2);

    this.game.session.active.bonusCounter = value & ACTOR_RULES.byteMask;

    return { value, clamped: previous < 2 };
  }
}
