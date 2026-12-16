// A thrown thing's vertical offset was recorded as rows (negative is above the thrower); the game now
// states it as a height above the thrower (positive is up). The pins hash the recorded sign.

/**
 * `value` with every `yOffset` in it as the pins recorded it. Whatever holds none is returned as it
 * is, so the pictures and other references the recorded selectors look up by identity stay intact; a
 * value met again on the way (the tables refer to one another) is not walked twice.
 */
export function recordedYOffsets(value, visited = new Set()) {
  if (value === null || typeof value !== 'object' || visited.has(value)) {
    return value;
  }

  visited.add(value);

  if (Array.isArray(value)) {
    const items = value.map((item) => recordedYOffsets(item, visited));

    return items.some((item, index) => item !== value[index]) ? items : value;
  }

  let changed = false;
  const entries = Object.entries(value).map(([key, inner]) => {
    const recorded =
      key === 'yOffset' && typeof inner === 'number' ? 0 - inner : recordedYOffsets(inner, visited);

    changed ||= recorded !== inner;

    return [key, recorded];
  });

  return changed ? Object.fromEntries(entries) : value;
}
