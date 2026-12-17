# The original streets' layouts

One file for each of the original's five street pictures: its size, the columns where each restart point
begins, becomes playable and ends, and the rectangle a restart point redrew (`patch`). Streets 6 to 10
used the pictures of 1 to 5. The pictures themselves are gone (2026-12-17; the tag `dos-verification-v1`
keeps them): the game draws its own, and these layouts are what its streets keep of the originals.
[street-scenery.test.mjs](../../street-scenery.test.mjs) checks each street's restart points against them,
[original-panoramas.test.mjs](../../original-panoramas.test.mjs) each picture's size, and the stand-in
artwork of the drawing tests is laid out by them.
