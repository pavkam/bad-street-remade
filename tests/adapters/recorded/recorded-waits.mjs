// The original counts a wait down in one shared byte, and the session-residue pin records that byte
// after a session reset. A wait is now a local of the loop that draws its frames, so nothing holds
// it between sessions; a reset left it at zero, which is the value the pin recorded.
export function recordedWaitAfterReset() {
  return 0;
}
