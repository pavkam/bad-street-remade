/**
 * Where the attack that holds a partner stands. Every writer stores one of these four (the
 * original kept them as the bytes 0, 1, 254 and 255 and compared them by order).
 */
export const HoldState = {
  /**
   * The attacker has let go of its target. RULE (play reaches both: 40 against 8 tests
   * of a transformed victim over every tape): a transformed victim of a released attacker leaves its
   * fight cloud as it is; one whose attacker has gone on to a new action (Idle) first restores its artwork.
   */
  Released: 'released',
  /** Nothing in progress: the attacker started its next action. */
  Idle: 'idle',
  /** An attack has begun and no target has been chosen. */
  Active: 'active',
  /** The attack has chosen its target. */
  Selected: 'selected',
} as const;

export type HoldState = (typeof HoldState)[keyof typeof HoldState];

/** An attack is under way: it has begun, and has not yet let go. */
export function isLinkedAttackInProgress(state: HoldState): boolean {
  return state === HoldState.Active || state === HoldState.Selected;
}

/** The attack has not yet chosen a target, so the held actor may already recover. */
export function canRecoverFromLinkedAttack(state: HoldState): boolean {
  return state !== HoldState.Selected;
}

/** The attacker has gone on to something else (or is acting), not let go and not holding. */
export function hasLinkedAttackerMovedOn(state: HoldState): boolean {
  return state === HoldState.Idle || state === HoldState.Active;
}

/** The attacker has gone idle: it started a selection of its own. */
export function isLinkedAttackerIdle(state: HoldState): boolean {
  return state === HoldState.Idle;
}

/** The attack has ended or never began. */
export function isLinkedAttackOver(state: HoldState): boolean {
  return state === HoldState.Released || state === HoldState.Idle;
}
