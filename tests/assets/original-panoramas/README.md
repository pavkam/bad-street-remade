# The original street backgrounds

The five panoramas and their two patches as the original drew them, the pictures the DOS recordings
were made with. The game ships its own under `assets/graphics/panoramas/` and may repaint them; the
checks that compare the game with the recordings, the pinned pictures and the journeys draw the streets
from this set (`tests/adapters/original-artwork.mjs`), so a repainted street does not change what they
compare. `tests/original-panoramas.test.mjs` checks that each shipped background keeps the size, the
restart points and the patch rectangles of its original.

Do not edit these files: they are part of the recorded evidence.
