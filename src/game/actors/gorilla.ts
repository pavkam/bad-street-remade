import { ANIMATION_CONTENT as gorillaContent } from '../../data/actor-animations/gorilla.js';
import { ActionMode, Facing } from '../game-rules.js';
import { type ActionSelection, Impact, SpawnBehavior } from './action.js';
import type { ActorSequence } from './actor.js';
import { CombatantActor } from './combatant.js';
import { ACTOR_RULES } from './rule-values.js';

/** Owns its behavior methods and mutable action context. */
export class GorillaActor extends CombatantActor {
  override initialBehavior(mode: SpawnBehavior): ActionSelection {
    switch (mode) {
      case SpawnBehavior.Default:
        return this.select(this.gorillaApproach.bind(this), 'spawn:default');
      case SpawnBehavior.Patrol:
        return this.select(this.boundaryApproach.bind(this), 'spawn:Patrol', {
          allowsLinkedFollowup: false,
        });
      default:
        throw new Error(`Unsupported initial behavior: ${mode}`);
    }
  }

  override impactResponse(impact: Impact): ActionSelection {
    switch (impact) {
      case Impact.Lift:
        return this.unsupportedResponse('impact:Lift', {
          allowsLinkedFollowup: true,
          facingOnRefresh: Facing.Left,
        });
      default:
        return super.impactResponse(impact);
    }
  }

  protected override timeoutResponse(): ActionSelection {
    return this.select(this.mafiosoExit.bind(this), 'timeout', {
      allowsLinkedFollowup: false,
      facingOnRefresh: Facing.Left,
    });
  }

  protected *gorillaApproach(): ActorSequence {
    cycle1: for (;;) {
      this.disableLinkedCommandBypass();
      this.state.actionMode = ActionMode.ForcedOnly;
      this.face('linked');
      yield* this.gorillaWalk();
      this.react(
        'interruptible',
        () => this.comparePlayerHorizontalDistanceWithThirtyThree().near,
        { name: 'gorillaNearAttack', create: () => this.gorillaNearAttack() },
      );
      continue cycle1;
    }
  }

  protected *gorillaNearAttack(): ActorSequence {
    yield this.presentFrame(gorillaContent.gorillaNearAttack.frames[0]);
    yield* this.gorillaProjectileAttack();
    this.face('reverse');

    cycle1: for (;;) {
      yield* this.gorillaWalk();

      if (this.repeat(gorillaContent.gorillaNearAttack.repeatCounts[0])) {
        continue cycle1;
      } else {
        yield this.refresh();

        return;
      }
    }
  }

  protected *boundaryApproach(): ActorSequence {
    this.disableLinkedCommandBypass();
    this.face('linked');
    this.state.actionMode = ActionMode.ForcedOnly;

    if (this.compareEntityXWithWrapDependentLimit().below) {
      yield* this.gorillaWalk();
      yield this.refresh();
    } else {
      cycle1: for (;;) {
        yield* this.gorillaJumpAttack();

        if (this.randomAtLeast(gorillaContent.boundaryApproach.randomThresholds[0])) {
          continue cycle1;
        } else {
          this.react('interruptible', () => this.compareEntityXWithWrapDependentLimit().below, {
            name: 'boundaryTurn',
            create: () => this.boundaryTurn(),
          });

          cycle2: for (;;) {
            if (this.comparePlayerHorizontalDistanceWithFortyFive().near) {
              yield* this.gorillaLeap();

              cycle3: for (;;) {
                phase4: {
                  if (this.comparePlayerHorizontalDistanceWithStageMargin().near) {
                    yield this.presentFrame(gorillaContent.boundaryApproach.frames[0]);
                    yield* this.gorillaProjectileAttack();
                    this.face('reverse');
                    break phase4;
                  } else {
                    break phase4;
                  }
                }

                yield* this.gorillaWalk();
                continue cycle3;
              }
            } else {
              yield* this.gorillaWalk();
              continue cycle2;
            }
          }
        }
      }
    }
  }

  protected *boundaryTurn(): ActorSequence {
    this.face('linked');
    yield this.presentFrame(gorillaContent.boundaryTurn.frames[0]);
    yield this.refresh();
  }

  protected *gorillaProjectileAttack(): ActorSequence {
    this.state.actionMode = ActionMode.ForcedOnly;
    this.face('linked');
    this.enableLinkedCommandBypass();
    yield this.presentFrame(gorillaContent.gorillaProjectileAttack.frames[0]);

    cycle1: for (;;) {
      phase2: {
        if (!this.spawn(gorillaContent.gorillaProjectileAttack.spawns[0])) {
          break phase2;
        } else {
          yield this.presentFrame(gorillaContent.gorillaProjectileAttack.frames[1]);
          yield this.presentFrame(gorillaContent.gorillaProjectileAttack.frames[2]);
          yield this.presentFrame(gorillaContent.gorillaProjectileAttack.frames[3]);

          if (this.repeat(gorillaContent.gorillaProjectileAttack.repeatCounts[0])) {
            continue cycle1;
          } else {
            break phase2;
          }
        }
      }

      this.disableLinkedCommandBypass();
      yield this.presentFrame(gorillaContent.gorillaProjectileAttack.frames[4]);

      return;
    }
  }

  protected *gorillaJumpAttack(): ActorSequence {
    yield this.presentFrame(gorillaContent.gorillaJumpAttack.frames[0]);
    phase1: {
      if (!this.replaceAsset(gorillaContent.gorillaJumpAttack.variants[0])) {
        break phase1;
      } else {
        this.state.actionMode = ActionMode.Locked;
        yield this.presentFrame(gorillaContent.gorillaJumpAttack.frames[1]);
        yield this.presentFrame(gorillaContent.gorillaJumpAttack.frames[2]);
        yield this.presentFrame(gorillaContent.gorillaJumpAttack.frames[3]);
        yield this.presentFrame(gorillaContent.gorillaJumpAttack.frames[4]);
        yield this.presentFrame(gorillaContent.gorillaJumpAttack.frames[5]);
        yield this.presentFrame(gorillaContent.gorillaJumpAttack.frames[6]);
        yield this.presentFrame(gorillaContent.gorillaJumpAttack.frames[7]);
        yield this.presentFrame(gorillaContent.gorillaJumpAttack.frames[8]);
        this.spawn(gorillaContent.gorillaJumpAttack.spawns[0]);
        yield this.presentFrame(gorillaContent.gorillaJumpAttack.frames[9]);
        yield this.presentFrame(gorillaContent.gorillaJumpAttack.frames[10]);
        yield this.presentFrame(gorillaContent.gorillaJumpAttack.frames[11]);
        yield this.presentFrame(gorillaContent.gorillaJumpAttack.frames[12]);
        yield this.presentFrame(gorillaContent.gorillaJumpAttack.frames[13]);
        yield this.presentFrame(gorillaContent.gorillaJumpAttack.frames[14]);
        yield this.presentFrame(gorillaContent.gorillaJumpAttack.frames[15]);
        this.sound(gorillaContent.gorillaJumpAttack.sounds[0]);
        yield this.presentFrame(gorillaContent.gorillaJumpAttack.frames[16]);
        this.setRendererResponseToFive();
        this.replaceAsset(gorillaContent.gorillaJumpAttack.variants[1]);
        break phase1;
      }
    }

    this.state.actionMode = ActionMode.Interruptible;
    yield this.presentFrame(gorillaContent.gorillaJumpAttack.frames[17]);
  }

  protected *gorillaWalk(): ActorSequence {
    yield this.presentFrame(gorillaContent.gorillaWalk.frames[0]);
    yield this.presentFrame(gorillaContent.gorillaWalk.frames[1]);
    yield this.presentFrame(gorillaContent.gorillaWalk.frames[2]);
  }

  protected *gorillaLeap(): ActorSequence {
    yield this.presentFrame(gorillaContent.gorillaLeap.frames[0]);
    this.state.actionMode = ActionMode.Locked;
    phase1: {
      if (!this.replaceAsset(gorillaContent.gorillaLeap.variants[0])) {
        break phase1;
      } else {
        yield this.presentFrame(gorillaContent.gorillaLeap.frames[1]);
        yield this.presentFrame(gorillaContent.gorillaLeap.frames[2]);
        yield this.presentFrame(gorillaContent.gorillaLeap.frames[3]);
        yield this.presentFrame(gorillaContent.gorillaLeap.frames[4]);
        yield this.presentFrame(gorillaContent.gorillaLeap.frames[5]);
        yield this.presentFrame(gorillaContent.gorillaLeap.frames[6]);
        yield this.presentFrame(gorillaContent.gorillaLeap.frames[7]);
        yield this.presentFrame(gorillaContent.gorillaLeap.frames[8]);
        yield this.presentFrame(gorillaContent.gorillaLeap.frames[9]);
        yield this.presentFrame(gorillaContent.gorillaLeap.frames[10]);
        yield this.presentFrame(gorillaContent.gorillaLeap.frames[11]);
        yield this.presentFrame(gorillaContent.gorillaLeap.frames[12]);
        yield this.presentFrame(gorillaContent.gorillaLeap.frames[13]);
        yield this.presentFrame(gorillaContent.gorillaLeap.frames[14]);
        yield this.presentFrame(gorillaContent.gorillaLeap.frames[15]);
        this.sound(gorillaContent.gorillaLeap.sounds[0]);
        yield this.presentFrame(gorillaContent.gorillaLeap.frames[16]);
        this.setRendererResponseToFive();
        this.replaceAsset(gorillaContent.gorillaLeap.variants[1]);
        break phase1;
      }
    }

    this.state.actionMode = ActionMode.Interruptible;
  }

  enableLinkedCommandBypass(): void {
    this.game.entities.linkedCommandBypass = 1;
  }

  disableLinkedCommandBypass(): void {
    this.game.entities.linkedCommandBypass = 0;
  }

  setRendererResponseToFive(): void {
    this.game.renderer.rendererResponseCount = ACTOR_RULES.shortRenderResponse;
  }

  comparePlayerHorizontalDistanceWithFortyFive(): {
    distance: number;
    near: boolean;
    equal: boolean;
  } {
    const distance = this.horizontalPlayerDistance();

    return {
      distance,
      near: distance < ACTOR_RULES.nearPlayerDistance,
      equal: distance === ACTOR_RULES.nearPlayerDistance,
    };
  }

  comparePlayerHorizontalDistanceWithThirtyThree(): {
    distance: number;
    near: boolean;
    equal: boolean;
  } {
    const distance = this.horizontalPlayerDistance();

    return {
      distance,
      near: distance < ACTOR_RULES.mediumPlayerDistance,
      equal: distance === ACTOR_RULES.mediumPlayerDistance,
    };
  }
}
