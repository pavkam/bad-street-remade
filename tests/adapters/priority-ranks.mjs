// The sound priorities are compared by order only (a request replaces the playing cue when its priority is
// higher), so the original's numbers 0, 1, 3, 4, 90, ... 255 and the ladder's rungs 0 to 12 are the same
// catalog. A priority list is turned into its dense ranks: 0 for the lowest value, 1 for the next, and so on.
export function priorityRanks(priorities) {
  const levels = [...new Set(priorities)].sort((a, b) => a - b);

  return priorities.map((priority) => levels.indexOf(priority));
}
