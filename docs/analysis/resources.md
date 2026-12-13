# Original resource loading and current rendering ownership

The loading functions described below are historical DOS evidence, preserved only in offline fixtures. Production has no resource loader or filename IDs. See [artwork ownership](../artwork-ownership.md) for direct browser startup and rendering state.

The original dispatcher at `845D` selects a filename and destination, `9032` builds the filename, and `9052` performs the DOS read. The [pre-removal loader](../../tools/verification/data-codecs/resource-reference.ts) is retained for offline comparisons. The table near `840B` contains destination-offset high bytes, not resource lengths. The DOS reader always requests up to `FFFF` bytes.

| Index | File           | Startup destination                           | File bytes |
| ----- | -------------- | --------------------------------------------- | ---------- |
| 1     | `BRCHR.BIN`    | Module DS:`C800`                              | 2,656      |
| 3     | `MINDSCAP.PIC` | Segment CS+`0C00`:`0000`, then copy to `B800` | 16,384     |
| 4     | `TITLE.PIC`    | Module DS:`C000`                              | 10,001     |
| 5     | `BRNIB.DAT`    | Stack/data SS:`0000`                          | 36,154     |
| 6     | `NEWMAT.DAT`   | Module DS:`B000`                              | 3,996      |

Names, byte counts and call-site destinations are original-file/static evidence. Entries 0 and 2 contain placeholder-looking source bytes and are not treated as additional game resources. Different file lifetimes overlap: title data around `C000` later becomes gameplay workspace.

The filename builder uses `(CL<<8)|BL` as source and `(CH<<8)|AL` as count. CH must be zero at ordinary short-name callers; this is a real precondition, not a decompiler signature. The DOS reader assembles its destination offset from BL/CL, changes DS to DI only for the read, then restores it for close/error handling.

Open/close errors enter a printed-message/key-wait path. **Read carry and returned byte count are ignored.** Controlled DOS probes confirmed that failed/short reads return normally when close succeeds. Preserve that behavior in offline DOS-service experiments; browser startup validates bundled artwork instead.

[prepareTitleTilePlanes](../../src/game/rendering/scene/setup.ts) processes title data: a trailing nibble becomes `851F`, 1,000 bytes are nibble-masked into `E800`, and another 1,000-byte plane is relocated into `E000`. Reverse-copy order avoids overlap corruption. Decoding final glyph/color use remains a rendering task.

[drawCgaSpans](../../src/game/rendering/raster/cga-spans.ts) selects span callback `9643` for mode 9, `9583` for mode 13, otherwise `94C7`. [decodeClippedSpriteSpans](../../src/game/rendering/sprites/spans.ts) builds clipped sprite spans from SS-based resource pointers. Its callbacks remove their return address, consume a sentinel-terminated stack list and jump back through `9217`. These need explicit adapter contracts rather than inferred C arguments.

The faithful Canvas path requires decoding the original asset bytes, translating the actual span/video routines and displaying their video-buffer result. Tile dimensions and the initial BIOS mode alone do not establish all backend layouts. The native renderer now executes those span/video routines and Canvas displays their buffer. Whole-scene comparisons include video memory; supported browser profiles are CGA and EGA; original Tandy and other excluded hardware remain outside the browser scope.
