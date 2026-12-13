# Tile UI, score and alternating players

The primary logical tile plane is `DS:D400`; an auxiliary/cache plane is `DS:E800`. Each holds 1,000 cells, 40 columns by 25 rows. Their exact compositing and physical pixel interpretation still depend on the video backends.

[writePrimaryTile](../../src/game/rendering/tiles.ts) writes a primary tile only when changed and **falls into** [invalidateTileRectangle](../../src/game/rendering/tiles.ts). [writeOverlayTile](../../src/game/rendering/tiles.ts) does the analogous auxiliary write and reloads AL after flushing. Cell invalidation sets `855D..8560` to `[column*4, column*4+4, row*8, row*8+8]`. Its call through `7AE0` enters **8273**, skipping the inline-data prologue at 8264. Those entry paths cannot be substituted for one another.

[drawEncodedTileText](../../src/game/rendering/tiles.ts) destructively biases a logical cursor by `D400`. [drawEncodedTileText](../../src/game/rendering/tiles.ts) draws an encoded byte stream: low-bit bytes become glyph `byte-2F`, `FF` terminates, and other high-bit bytes add a skip to the biased cursor. The source index still contributes to the destination. This is not a normal string/newline API; byte-cursor wrap and returned AL need review for long streams.

[addPackedBcdScore](../../src/game/session/score.ts) adds valid packed-BCD score amounts through three bytes `7556..7558`, low significance first, using DAA and carry. The score wraps modulo 1,000,000. [drawBcdScore](../../src/game/rendering/tiles.ts) produces six high-first digits at `7559..755E`, blanks leading zeroes and uses glyph 1 for the final zero. Score addition and drawing were tested against original instructions, with rectangle/lives redraw boundaries controlled.

The life award condition is the **resulting high BCD byte equal to 05 or 10**, with lives not equal to 5. Thus this routine can award repeatedly while the score remains in 50,000–59,999 or 100,000–109,999, until lives reach 5. There is no threshold-crossing latch here. That is evidence from instructions and probes, regardless of what a conventional scoring implementation might do.

[switchPlayerState](../../src/game/session/players.ts) switches players only when mode is not single-player and the alternate player has lives. It exchanges lives, scores, stage state and two 20-byte buffers. At `08BA/08BE`, however, the old `75AA` byte is written into **both** `762E` and `75AA`; the old active value is lost. Unequal values were tested to establish this behavior. The other state pairs swap normally.

[advanceStageState](../../src/game/session/players.ts) advances displayed decimal stage digits while selecting physical stage variants through `[1,2,3,4,5,6,7,9,10,8,6]`. Preserve those separate identities. [initializePlayerSessionState](../../src/game/session/hud.ts) initializes player sessions and [drawLivesBar](../../src/game/rendering/tiles.ts) draws life bars with inline rectangle bytes; those larger paths remain statically reviewed.

Scratch addresses `7544..754D` and `7559..755E` change roles across calls. The catalogue records their aliases instead of declaring permanent tile pointers or score strings. The future port must preserve their lifetimes and interactions.
