// A spawn used to answer with three values: whether an actor was created, whether the request was
// accepted (a refused one is asked again), and the slot. It answers with one word now; the recordings
// hold the booleans.
export function recordedSpawn(result) {
  return { initialized: result === 'spawned', accepted: result !== 'retry' };
}
