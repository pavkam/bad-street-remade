/** Historical streams belong only to differential fixtures. Production uses Math.random. */
function sample(initialSeed, bound) {
  let seed = initialSeed;
  let mask = 1;

  while (mask < bound) {
    mask = (mask * 2 + 1) & 255;
  }

  for (;;) {
    seed = ((seed * 2) ^ (seed >= 128 ? 0x1d : 0)) & 255;
    const value = seed & mask;

    if (value < bound) {
      return { seed, value };
    }
  }
}

export function originalRandomFromImage(image, bound) {
  const result = sample(image.readByte(0x7542), bound);

  image.writeByte(0x7542, result.seed);
  image.writeByte(0x7543, result.value);

  return result.value;
}

export function originalRandomStream() {
  let seed = 85;

  return (bound) => {
    const result = sample(seed, bound);

    seed = result.seed;

    return result.value;
  };
}
