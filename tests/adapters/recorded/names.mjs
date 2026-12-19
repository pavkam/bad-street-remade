// Frozen recordings used these spellings in identifiers, scenario titles and image seeds.
// Only translate names at a recording boundary. The game has one name for each unit.
const identifiers = {
  thug: 'mafioso',
  shorty: 'scalper',
  dribbler: 'basket-baller',
  'black-belt': 'karate-guy',
  bruiser: 'fatty',
  biker: 'motorcyclist',
  'invisible-shorty': 'invisible-scalper',
  'thug-from-left': 'mafioso-from-left',
  'thug-from-right': 'mafioso-from-right',
  'riding-biker': 'riding-motorcyclist',
  'thug-outer-strike': 'mafioso-outer-strike',
  'thug-middle-strike': 'mafioso-middle-strike',
  headbutt: 'forward-strike',
  'knee-drive': 'lift-strike',
};

function pascal(name) {
  return name.replace(/(^|-)(\w)/g, (_, dash, letter) => letter.toUpperCase());
}

const before = new Map([
  ['the biker recovers', 'the motorcyclist recovers'],
  ['the headbutt lands', 'the strike forward lands'],
  ['the player drives a knee into the opponent', 'the player lifts someone'],
  ['the spinning kick lands', 'the side kick lands'],
]);
const after = new Map([['held linked strike', 'overhead throw']]);

for (const [current, original] of Object.entries(identifiers)) {
  before.set(current, original);
  before.set(pascal(current), pascal(original));
  after.set(original, current);
  after.set(original.replaceAll('-', ' '), current.replaceAll('-', ' '));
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

const playerActions = new Map([
  ['punchCombo', 'combinationStrike'],
  ['twoHandedPunch', 'extendedStrike'],
  ['headbutt', 'forwardStrike'],
  ['lowGrab', 'forwardThrow'],
  ['overheadThrow', 'heldLinkedStrike'],
  ['kneeDrive', 'liftStrike'],
  ['bodySlam', 'raisedStrike'],
  ['swingOpponent', 'repeatedStrike'],
  ['risingLowBlow', 'risingStrike'],
  ['spinKick', 'sweep'],
  ['turningKnee', 'turningStrike'],
]);

/** The cue catalog and the traces name player actions by the old move names. */
export function recordedPlayerAction(action) {
  return playerActions.get(action) ?? action;
}

/** The cue catalog also named attacks after the actor. */
export function recordedRequest(family, action) {
  if (family === 'player') {
    return `player.${recordedPlayerAction(action)}`;
  }

  const name = recordedName(family);

  return `${name}.${action.replace(family, name).replace(pascal(family), pascal(name))}`;
}
