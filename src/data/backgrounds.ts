/**
 * Decision (kept): the five layout ids stay plain numbers, the row of `STREET_CUES` for a street.
 * Levels select one with `backgroundLayout` (`(level - 1) % 5` for the shipped ten, so levels five
 * apart share a layout), and a registered street may borrow another's row. They are keys of authored
 * data, not original stream offsets: the original's five layout streams (module offsets 20AD, 2110,
 * 213B, 21C0 and 2223) are not read by the browser build, which paints each street from its panorama.
 * Names would add a second spelling for the same five rows, so the numbers stay and the table below
 * is ordered by them.
 */
export type BackgroundLayoutId = 0 | 1 | 2 | 3 | 4;

export interface StreetCues {
  readonly firstColumn: number;
  readonly endColumn: number;
  readonly extraHitGroupsOnEntry: number;
  readonly extraHitGroupsByColumn: Readonly<Partial<Record<number, number>>>;
}

// Every scenery check during a hit draws one group of four offsets. These are the
// additional groups when a new column releases work. A retry in the same column draws the base group.
//
// Decision (kept): the per-column tables stay as measured data, one table per street and one extra
// for the last Encounter 5 checkpoint, keyed by world column. Their only observable effect is how many
// random draws a scenery check consumes, which the replays pin through the sequence of random
// bounds; the original draws them in the conditional response randomization at 1FE7h while it
// interprets the layout stream, which is not reproduced, so the counts cannot be derived from
// anything else. Provenance: measured on the original for all 26 reachable level and checkpoint
// starts (tests/fixtures/street-hit-cues.json, reproduced by tools/artwork/verify-street-cues.mjs;
// the routine is catalogued in docs/modernization-inventory.md). This is the one original address
// left under src/, kept as that provenance pointer.

const firstStreetHitGroups = {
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
  65: 1,
  70: 1,
  72: 1,
  82: 1,
  96: 3,
  97: 2,
  103: 2,
  109: 4,
};

const secondStreetHitGroups = {
  8: 1,
  18: 1,
  20: 1,
  28: 1,
  30: 1,
  38: 1,
  40: 1,
  50: 1,
  52: 1,
  60: 1,
  62: 1,
  70: 1,
  72: 1,
  82: 1,
  102: 1,
  112: 1,
};

const thirdStreetHitGroups = {
  4: 2,
  7: 2,
  10: 2,
  13: 6,
  16: 1,
  20: 1,
  24: 1,
  28: 1,
  32: 1,
  36: 1,
  40: 1,
  44: 1,
  48: 1,
  52: 1,
  56: 1,
  60: 1,
  64: 1,
  68: 1,
  72: 1,
  76: 1,
  80: 1,
  84: 1,
  88: 1,
  110: 3,
  113: 2,
  116: 3,
  119: 3,
  122: 3,
  125: 2,
  128: 3,
  131: 6,
  132: 1,
  136: 1,
  140: 1,
  144: 1,
  148: 1,
  152: 1,
};

const fourthStreetHitGroups = {
  1: 1,
  4: 1,
  5: 1,
  8: 1,
  9: 1,
  12: 1,
  13: 1,
  23: 1,
  24: 1,
  27: 1,
  28: 1,
  31: 1,
  32: 1,
  35: 1,
  36: 1,
  40: 1,
  44: 1,
  46: 1,
  53: 1,
  54: 1,
  61: 1,
  71: 1,
  78: 1,
  79: 1,
  86: 1,
  88: 1,
  98: 1,
  100: 1,
  108: 1,
  118: 1,
  126: 1,
  134: 1,
  154: 1,
  164: 1,
  182: 1,
  192: 1,
  194: 1,
  204: 1,
  206: 1,
  210: 1,
  212: 1,
  216: 1,
  217: 1,
  227: 1,
};

const fifthStreetHitGroups = {
  5: 1,
  21: 1,
  23: 1,
  36: 1,
  40: 1,
  42: 1,
  46: 1,
  48: 1,
  52: 1,
  54: 1,
  58: 1,
  60: 1,
  70: 1,
  74: 1,
  78: 1,
  80: 1,
  85: 1,
  87: 1,
  91: 1,
  93: 1,
  97: 1,
  99: 1,
  103: 1,
  105: 1,
  121: 1,
  123: 1,
  128: 1,
  138: 1,
  142: 1,
  146: 1,
  150: 1,
  160: 1,
  164: 1,
  168: 1,
  172: 1,
  173: 1,
  183: 1,
  193: 1,
  213: 1,
};

const fifthStreetFinalHitGroups = {
  136: 1,
  140: 1,
  150: 1,
  154: 1,
  158: 1,
  162: 1,
  163: 1,
  173: 1,
  183: 1,
  203: 1,
};

export const STREET_CUES: readonly (readonly StreetCues[])[] = [
  [
    {
      firstColumn: 0,
      endColumn: 116,
      extraHitGroupsOnEntry: 4,
      extraHitGroupsByColumn: firstStreetHitGroups,
    },
    {
      firstColumn: 40,
      endColumn: 116,
      extraHitGroupsOnEntry: 2,
      extraHitGroupsByColumn: firstStreetHitGroups,
    },
  ],
  [
    {
      firstColumn: 0,
      endColumn: 148,
      extraHitGroupsOnEntry: 5,
      extraHitGroupsByColumn: secondStreetHitGroups,
    },
    {
      firstColumn: 62,
      endColumn: 148,
      extraHitGroupsOnEntry: 5,
      extraHitGroupsByColumn: secondStreetHitGroups,
    },
  ],
  [
    {
      firstColumn: 0,
      endColumn: 174,
      extraHitGroupsOnEntry: 4,
      extraHitGroupsByColumn: thirdStreetHitGroups,
    },
    {
      firstColumn: 40,
      endColumn: 174,
      extraHitGroupsOnEntry: 5,
      extraHitGroupsByColumn: thirdStreetHitGroups,
    },
    {
      firstColumn: 100,
      endColumn: 174,
      extraHitGroupsOnEntry: 3,
      extraHitGroupsByColumn: thirdStreetHitGroups,
    },
  ],
  [
    {
      firstColumn: 0,
      endColumn: 236,
      extraHitGroupsOnEntry: 5,
      extraHitGroupsByColumn: fourthStreetHitGroups,
    },
    {
      firstColumn: 61,
      endColumn: 236,
      extraHitGroupsOnEntry: 5,
      extraHitGroupsByColumn: fourthStreetHitGroups,
    },
    {
      firstColumn: 154,
      endColumn: 236,
      extraHitGroupsOnEntry: 5,
      extraHitGroupsByColumn: fourthStreetHitGroups,
    },
  ],
  [
    {
      firstColumn: 0,
      endColumn: 233,
      extraHitGroupsOnEntry: 5,
      extraHitGroupsByColumn: fifthStreetHitGroups,
    },
    {
      firstColumn: 54,
      endColumn: 233,
      extraHitGroupsOnEntry: 5,
      extraHitGroupsByColumn: fifthStreetHitGroups,
    },
    {
      firstColumn: 132,
      endColumn: 223,
      extraHitGroupsOnEntry: 5,
      extraHitGroupsByColumn: fifthStreetFinalHitGroups,
    },
  ],
];
