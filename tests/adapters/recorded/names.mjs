// Frozen recordings used these spellings in identifiers, scenario titles and image seeds.
// Only translate names at a recording boundary. The game has one name for each unit.
const units = {
  thug: 'mafioso',
  shorty: 'scalper',
  dribbler: 'basket-baller',
  'black-belt': 'karate-guy',
  bruiser: 'fatty',
  biker: 'motorcyclist',
};

function pascal(name) {
  return name.replace(/(^|-)(\w)/g, (_, dash, letter) => letter.toUpperCase());
}

const before = new Map(Object.entries(units));
const after = new Map();

for (const [current, original] of Object.entries(units)) {
  before.set(pascal(current), pascal(original));
  after.set(original, current);
  after.set(original.replaceAll('-', ' '), current.replaceAll('-', ' '));
}

// Compound names use the same actor as their stem.
for (const [current, original] of [
  ['invisible-shorty', 'invisible-scalper'],
  ['thug-from-left', 'mafioso-from-left'],
  ['thug-from-right', 'mafioso-from-right'],
  ['the biker recovers', 'the motorcyclist recovers'],
  ['riding-biker', 'riding-motorcyclist'],
  ['thug-outer-strike', 'mafioso-outer-strike'],
  ['thug-middle-strike', 'mafioso-middle-strike'],
]) {
  before.set(current, original);
  before.set(pascal(current), pascal(original));
  after.set(original, current);
}

/** The spelling used in recorded rows, before they were hashed. */
export function recordedName(name) {
  return before.get(name) ?? name;
}

/** Match a preset across builds without changing either build's lookup key. */
export function currentName(name) {
  return after.get(name) ?? name;
}

/** Present the recorded scenarios under their current titles, preserving order and values. */
export function scenarios(records) {
  const pattern = new RegExp(`\\b(${[...after.keys()].join('|')})\\b`, 'g');

  return Object.fromEntries(
    Object.entries(records).map(([label, record]) => [label.replace(pattern, currentName), record]),
  );
}

/** Store a table with the same keys that its recording used. */
export function recordedKeys(values) {
  return Object.fromEntries(
    Object.entries(values).map(([key, value]) => [recordedName(key), value]),
  );
}

/** A pose as identified in the unit traces. */
export function recordedPose(sheet, name) {
  return name.replace(/^Shorty/, 'Scalper');
}

/** The image identifier used as a seed for deterministic test artwork. */
export function recordedPicture(image) {
  if (image === undefined) {
    return image;
  }

  const [folder, pose] = image.split('/');

  return `${recordedName(folder)}/${pose}`;
}

/** The cue catalog also named attacks after the actor. */
export function recordedRequest(family, action) {
  const name = recordedName(family);

  return `${name}.${action.replace(family, name).replace(pascal(family), pascal(name))}`;
}
