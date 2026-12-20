# The original streets' layouts

One file for each of the original's five street pictures: its size, the columns where each restart point
begins, becomes playable and ends, and the rectangle a restart point redrew (`patch`). Streets 6 to 10
used the pictures of 1 to 5. The pictures themselves are gone (2026-12-17; the tag `dos-verification-v1`
keeps them): the game draws its own, and these layouts are what its streets keep of the originals.
[street-scenery.test.mjs](../../street-scenery.test.mjs) checks each street's restart points against them,
[panorama-sizes.test.mjs](../../panorama-sizes.test.mjs) the width and full height.
These files describe the original 168 visible rows at screen row 32. The new panoramas and the
[stand-in pictures](../../adapters/street-layouts.mjs) include all 200 rows. A patch starts at
its recorded row plus the layout’s vertical origin.
