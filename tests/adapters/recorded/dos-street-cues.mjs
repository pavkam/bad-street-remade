// The scenery checks of the original, as test data. The browser game keeps no such table: the
// original draws random numbers while it interprets a street's scenery stream, and only the
// replays and the comparison against the original see them.
//
// Every scenery check during a hit draws one group of four offsets. These are the
// additional groups when a new column releases work. A retry in the same column draws the base group.
//
// Decision (kept): the per-column tables stay as measured data, one table per street and one extra
// for the last Encounter 5 checkpoint, keyed by world column. Their only observable effect is how many
// random draws a scenery check consumes, which the replays pin through the sequence of random
// bounds; the original draws them in the conditional response randomization at 1FE7h while it
// interprets the layout stream, which is not reproduced, so the counts cannot be derived from
// anything else. Provenance: measured on the original for all 26 reachable level and checkpoint
// starts (tests/fixtures/street-hit-cues.json, recorded on the original; the tool is in the tag dos-verification-v1).
// In the original the layout interpreter is at 1DC6h, the conditional response randomization it
// calls is at 1FE7h and the scroll routine at 18C8h. A read-only comparison against the seven
// hash-verified originals (evidence commit 30da342def0e045a49adff4ea7f76b03e1b8fe8d) matched all
// 3,996 tile IDs, 42 motif dimensions and pointers, 234 placement/wait/finish commands and the 26
// reachable checkpoint start pairs, and found no command that chooses a random building. These are
// the only original addresses left in the repository outside the evidence tag, kept as that
// provenance pointer.

// The columns from `first` to `last` at every `step`th column, where a street's scenery repeats.
function every(step, first, last) {
  return Array.from({ length: Math.floor((last - first) / step) + 1 }, (_, i) => first + i * step);
}

// The extra groups by world column: `multiple` names the columns that draw more than one, `single` those that draw one.
function groupsAt(multiple, single) {
  const groups = { ...multiple };

  for (const column of single) {
    groups[column] = 1;
  }

  return groups;
}

function checkpoint(extraHitGroupsOnEntry, own = {}) {
  return { extraHitGroupsOnEntry, own };
}

// A street's checkpoints, which use `hitGroups` unless they say otherwise.
function street(hitGroups, checkpoints) {
  return checkpoints.map(({ extraHitGroupsOnEntry, own }) => ({
    extraHitGroupsOnEntry,
    extraHitGroupsByColumn: own.hitGroups ?? hitGroups,
  }));
}

const firstStreetHitGroups = groupsAt(
  {
    2: 2,
    8: 2,
    14: 2,
    20: 2,
    26: 2,
    32: 4,
    38: 4,
    47: 5,
    52: 2,
    58: 5,
    96: 3,
    97: 2,
    103: 2,
    109: 4,
  },
  [65, 70, 72, 82],
);

const secondStreetHitGroups = groupsAt(
  {},
  [8, 18, 20, 28, 30, 38, 40, 50, 52, 60, 62, 70, 72, 82, 102, 112],
);

const thirdStreetHitGroups = groupsAt(
  { 4: 2, 7: 2, 10: 2, 13: 6, 110: 3, 113: 2, 116: 3, 119: 3, 122: 3, 125: 2, 128: 3, 131: 6 },
  [...every(4, 16, 88), ...every(4, 132, 152)],
);

const fourthStreetHitGroups = groupsAt(
  {},
  [
    1, 4, 5, 8, 9, 12, 13, 23, 24, 27, 28, 31, 32, 35, 36, 40, 44, 46, 53, 54, 61, 71, 78, 79, 86,
    88, 98, 100, 108, 118, 126, 134, 154, 164, 182, 192, 194, 204, 206, 210, 212, 216, 217, 227,
  ],
);

const fifthStreetHitGroups = groupsAt(
  {},
  [
    5, 21, 23, 36, 40, 42, 46, 48, 52, 54, 58, 60, 70, 74, 78, 80, 85, 87, 91, 93, 97, 99, 103, 105,
    121, 123, 128, 138, 142, 146, 150, 160, 164, 168, 172, 173, 183, 193, 213,
  ],
);

const fifthStreetFinalHitGroups = groupsAt({}, [136, 140, 150, 154, 158, 162, 163, 173, 183, 203]);

// The scenery checks by the picture a street draws (its scenery's `panorama`): a street and the one
// five places later share a picture and so their checks. Each checkpoint lists the extra groups on
// entry and by world column. A picture without a row draws only the base group.

export const STREET_CUES = {
  'grey-stoops': street(firstStreetHitGroups, [checkpoint(4), checkpoint(2)]),
  'brick-rowhouses': street(secondStreetHitGroups, [checkpoint(5), checkpoint(5)]),
  'park-fence': street(thirdStreetHitGroups, [checkpoint(4), checkpoint(5), checkpoint(3)]),
  'brick-shopfronts': street(fourthStreetHitGroups, [checkpoint(5), checkpoint(5), checkpoint(5)]),
  'poster-walls': street(fifthStreetHitGroups, [
    checkpoint(5),
    checkpoint(5),
    checkpoint(5, { hitGroups: fifthStreetFinalHitGroups }),
  ]),
};
