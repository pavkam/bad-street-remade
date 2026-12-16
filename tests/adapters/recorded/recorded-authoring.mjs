// What an author writes was stated differently when the pins were recorded: a thrown thing's vertical
// offset in rows (negative above the thrower, now `yOffset` up positive) and a hit's `contactAhead` as
// `anchor`. The pins hash the recorded form.

/**
 * `value` with every `yOffset` in it as the pins recorded it. Whatever holds none is returned as it
 * is, so the pictures and other references the recorded selectors look up by identity stay intact; a
 * value met again on the way (the tables refer to one another) is not walked twice.
 */
export function recordedAuthoring(value, visited = new Map()) {
  if (value === null || typeof value !== 'object') {
    return value;
  }

  if (visited.has(value)) {
    return visited.get(value);
  }

  // Met again while it is being walked (a table that refers to itself): as it stands.
  visited.set(value, value);

  if (Array.isArray(value)) {
    const items = value.map((item) => recordedAuthoring(item, visited));

    const recordedItems = items.some((item, index) => item !== value[index]) ? items : value;

    visited.set(value, recordedItems);

    return recordedItems;
  }

  let changed = false;
  const entries = Object.entries(value).map(([key, inner]) => {
    const recorded =
      key === 'yOffset' && typeof inner === 'number'
        ? 0 - inner
        : recordedAuthoring(inner, visited);

    changed ||= recorded !== inner || key === 'contactAhead';

    return [key === 'contactAhead' ? 'anchor' : key, recorded];
  });

  const recordedValue = changed ? Object.fromEntries(entries) : value;

  visited.set(value, recordedValue);

  return recordedValue;
}
