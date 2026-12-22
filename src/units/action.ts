import { validateObject } from '../utils.js';
import type { Facing } from './facing.js';
import type { BehaviorFactory } from './unit-script.js';

export const SpawnBehavior = {
  Default: 'default',
  Patrol: 'patrol',
  FastApproach: 'fast-approach',
  MarginApproach: 'margin-approach',
  SlowApproach: 'slow-approach',
  RepeatedApproach: 'repeated-approach',
  NiceDogBubble: 'nice-dog-bubble',
  ExclamationBubble: 'exclamation-bubble',
  DamnKidsBubble: 'damn-kids-bubble',
  GoodKittyBubble: 'good-kitty-bubble',
  HereKittyBubble: 'here-kitty-bubble',
  GirlNameBubble: 'girl-name-bubble',
  /** Thrown from close by, straight at the face. */
  PointBlank: 'point-blank',
  Collectable: 'collectable',
  Bomb: 'bomb',
} as const;
/** A way of entering: one of these, or a name a family adds to `FamilyBehaviors` (as `FamilyImpacts`) and its own unit reads. */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- the shipped names, and open so that a family's declaration merges into it
export interface FamilyBehaviors extends Record<
  (typeof SpawnBehavior)[keyof typeof SpawnBehavior],
  true
> {}
export type SpawnBehavior = Extract<keyof FamilyBehaviors, string>;
export interface UnitBehavior {
  readonly create: BehaviorFactory;
}

/** An order of the player: two with one name from one press are the same order. */
export interface OrderIdentity {
  readonly kind: 'order';
  readonly name: string;
  /** What the same order is called for a player who has turned round while he carries it out. */
  readonly turned: string;
  /** Which press of the attack button asked for it. Pressing again asks again. */
  readonly press?: number | undefined;
}

/** Nobody asks the player for anything. */
export const NO_ORDER: OrderIdentity = { kind: 'order', name: 'none', turned: 'none' };

export type ActionIdentity = OrderIdentity | { readonly kind: 'intent'; readonly name: string };
export interface ActionPolicy {
  readonly facingOnRefresh?: Facing;
  /** The Black Belt follow-up is allowed unless the linked action specifically blocks it. */
  readonly allowsLinkedFollowup?: boolean;
}
export interface ActionSelection extends ActionPolicy {
  readonly allowsLinkedFollowup: boolean;
  readonly behavior: UnitBehavior;
  readonly identity: ActionIdentity;
}

/**
 * Override individual responses to signals or impacts. An absent key keeps the inherited
 * response. A handler that returns undefined explicitly ignores that event.
 */
export function responses<Event extends string>(
  inherited: (event: Event) => ActionSelection | undefined,
  handlers: Partial<Record<NoInfer<Event>, () => ActionSelection | undefined>>,
): (event: Event) => ActionSelection | undefined {
  if (typeof inherited !== 'function') {
    throw new TypeError('inherited must be a function');
  }

  validateObject(handlers, 'handlers');

  for (const [name, handler] of Object.entries(handlers)) {
    if (typeof handler !== 'function') {
      throw new TypeError(`handlers.${name} must be a function`);
    }
  }

  return (event) => (Object.hasOwn(handlers, event) ? handlers[event]?.() : inherited(event));
}

/** How a unit enters: the script it plays, alone or with the policy it starts under. */
export type Start =
  BehaviorFactory | { readonly play: BehaviorFactory; readonly policy: ActionPolicy };
/** The ways a unit can enter, by the name of the start. */
export type Starts = Readonly<Record<string, Start>>;

export type RequestPolicy = 'none' | 'interrupt' | 'forced';
/** A blow that lets go of the one it strikes, or one that takes hold of him. */
export type Struck = 'loose' | 'held';
/** The action a unit starts next, and whether it breaks in this update or waits for the running one to end. */
interface NextAction {
  readonly selection: ActionSelection;
  readonly startsNow: boolean;
  /** It answers a blow. */
  readonly struck?: Struck;
}

export interface UnitControl {
  defaultSelection: ActionSelection | null;
  lastSelection: ActionSelection | null;
  /** What starts next, in this update or when the action ends; none: the default selection, when it ends. */
  next: NextAction | null;
  /** A request waits here, apart from `next`, because it outlives it: an ignored request stays while `next` goes back to the default every update. */
  pending: {
    /** What the request asks for; none when the unit does not react to it. */
    readonly selection: ActionSelection | undefined;
    readonly policy: Exclude<RequestPolicy, 'none'>;
    /** It is a blow: whoever answers it is seen to be struck at once. */
    readonly struck?: Struck;
  } | null;
  /**
   * Whether a request that may interrupt was pending this update, taken or not. RULE (traced over
   * 58 starts of every tape): a signal the unit does not react to stays pending, and the next start
   * it makes while it may be interrupted still sets the running action aside (see beginAction), as if
   * the signal had been taken.
   */
  interruptRequested: boolean;
  /** The answer to death has started, or is starting in this update: nothing else may start. */
  dying: boolean;
  /** What a resume makes the last selection: the one the last request that set an action aside had; none yet: the default. */
  resumeSelection: ActionSelection | null;
  partnerIdentity: ActionIdentity | null;
}
export function unitControl(): UnitControl {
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

export function sameIdentity(
  left: ActionIdentity | null | undefined,
  right: ActionIdentity | null | undefined,
): boolean {
  if (!left || !right) {
    return left === right;
  }

  return (
    left.kind === right.kind &&
    left.name === right.name &&
    (left.kind !== 'order' || right.kind !== 'order' || left.press === right.press)
  );
}
