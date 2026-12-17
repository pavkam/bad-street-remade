import type { Button } from '../keyboard/index.js';
import type { Facing } from './facing.js';
import type { ActorSequence } from './actor.js';

export const SpawnBehavior = {
  Default: 'default',
  Patrol: 'patrol',
  FastApproach: 'fast-approach',
  MarginApproach: 'margin-approach',
  SlowApproach: 'slow-approach',
  RepeatedApproach: 'repeated-approach',
  UpperImpact: 'upper-impact',
  LowerImpact: 'lower-impact',
  CrossingImpact: 'crossing-impact',
  SecondaryImpact: 'secondary-impact',
  LinkedAttack: 'linked-attack',
  NiceDogBubble: 'nice-dog-bubble',
  ExclamationBubble: 'exclamation-bubble',
  Collectable: 'collectable',
  Bomb: 'bomb',
} as const;
/** A way of entering: one of these, or a name a family adds to `FamilyBehaviors` (as `FamilyImpacts`) and its own actor class reads. */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- the shipped names, and open so that a family's declaration merges into it
export interface FamilyBehaviors extends Record<
  (typeof SpawnBehavior)[keyof typeof SpawnBehavior],
  true
> {}
export type SpawnBehavior = Extract<keyof FamilyBehaviors, string>;
export interface ActorBehavior {
  readonly create: () => ActorSequence;
}

export type ActionIdentity =
  | { readonly kind: 'input'; readonly buttons: ReadonlySet<Button> }
  | { readonly kind: 'intent'; readonly name: string };
export interface ActionPolicy {
  readonly facingOnRefresh?: Facing;
  /** The karate follow-up is allowed unless the linked action specifically blocks it. */
  readonly allowsLinkedFollowup?: boolean;
}
export interface ActionSelection extends ActionPolicy {
  readonly allowsLinkedFollowup: boolean;
  readonly behavior: ActorBehavior;
  readonly identity: ActionIdentity;
}
export type RequestPolicy = 'none' | 'interrupt' | 'forced';
/** The action an actor starts next, and whether it breaks in this update or waits for the running one to end. */
interface NextAction {
  readonly selection: ActionSelection;
  readonly startsNow: boolean;
}

export interface ActorControl {
  defaultSelection: ActionSelection | null;
  lastSelection: ActionSelection | null;
  /** What starts next, in this update or when the action ends; none: the default selection, when it ends. */
  next: NextAction | null;
  /** A request waits here, apart from `next`, because it outlives it: an ignored request stays while `next` goes back to the default every update. */
  pending: {
    /** What the request asks for; none when the actor does not react to it. */
    readonly selection: ActionSelection | undefined;
    readonly policy: Exclude<RequestPolicy, 'none'>;
  } | null;
  /**
   * Whether a request that may interrupt was pending this update, taken or not. RULE (traced over
   * 58 starts of every tape): a signal the actor does not react to stays pending, and the next start
   * it makes while it may be interrupted still sets the running action aside (see beginAction), as if
   * the signal had been taken.
   */
  interruptRequested: boolean;
  /** The death response has started, or is starting in this update: nothing else may start. */
  dying: boolean;
  /** What a resume makes the last selection: the one the last request that set an action aside had; none yet: the default. */
  resumeSelection: ActionSelection | null;
  partnerIdentity: ActionIdentity | null;
}
export function createActorControl(): ActorControl {
  return {
    defaultSelection: null,
    lastSelection: null,
    next: null,
    pending: null,
    interruptRequested: false,
    dying: false,
    resumeSelection: null,
    partnerIdentity: null,
  };
}

function sameButtons(left: ReadonlySet<Button>, right: ReadonlySet<Button>): boolean {
  return left.size === right.size && [...left].every((button) => right.has(button));
}

export function sameIdentity(
  left: ActionIdentity | null | undefined,
  right: ActionIdentity | null | undefined,
): boolean {
  if (left?.kind !== right?.kind || !left || !right) {
    return left === right;
  }

  return left.kind === 'input' && right.kind === 'input'
    ? sameButtons(left.buttons, right.buttons)
    : left.kind === 'intent' && right.kind === 'intent' && left.name === right.name;
}
