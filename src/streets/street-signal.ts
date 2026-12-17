/** A method has already performed its work before its generator yields this scheduling signal. */
export enum StreetSignal {
  /** Carry on in the same update. */
  Continue,
  /** Carry on in the next update. */
  Pause,
  /** A step is blocked: try it again next update, and carry on once it succeeds. */
  Wait,
}
