// Original spellings used in the fixture tables.
const identifiers = {
  thug: 'mafioso',
  shorty: 'scalper',
  dribbler: 'basket-baller',
  'black-belt': 'karate-guy',
  bruiser: 'fatty',
  biker: 'motorcyclist',
  'bomb-drop': 'invisible-scalper',
  'thug-from-left': 'mafioso-from-left',
  'thug-from-right': 'mafioso-from-right',
  'riding-biker': 'riding-motorcyclist',
};

function pascal(name) {
  return name.replace(/(^|-)(\w)/g, (_, dash, letter) => letter.toUpperCase());
}

const before = new Map();

for (const [current, original] of Object.entries(identifiers)) {
  before.set(current, original);
  before.set(pascal(current), pascal(original));
}

/** The spelling used in recorded rows, before they were hashed. */
export function recordedName(name) {
  return before.get(name) ?? name;
}

/** Store a table with the same keys that its recording used. */
export function recordedKeys(values) {
  return Object.fromEntries(
    Object.entries(values).map(([key, value]) => [recordedName(key), value]),
  );
}
