# DOS executable packing check

Checked `game/badstr.exe` on 2026-10-14. **No known DOS executable packer was detected.** The startup code and the directly present game code support treating this copy as an unpacked executable; no unpacking step is indicated before continuing the analysis.

The checked SHA-256 is `8ac5b2f6a82de59ea939eda9a86454f060236d2d2c74d13bd8439d830577611b`. The file remains unchanged.

## Evidence

- A local scan with [Detect It Easy 3.21](https://github.com/horsicq/DIE-engine/releases/tag/3.21), with deep, heuristic, and aggressive scanning enabled, identifies the file as MSDOS and reports no known packer. The shipped DOS packer rules include LZEXE, PKLITE, EXEPACK, DIET, and other legacy compressors.
- Separate synthetic LZEXE and PKLITE signature controls are correctly identified. They validate that those rules are loaded and matching, rather than treating an empty or broken detector run as a negative result. These controls are scanner inputs only, not genuine compressed executables, and were not executed.
- Common text markers are absent, including `LZ90`, `LZ91`, `LZEXE`, `PKLITE`, `EXEPACK`, and `UPX!`. Marker absence alone is not sufficient to establish that a program is unpacked.
- The MZ entry is `0000:834C`, file offset `0x854C`. The [BadstrGame.run](../src/game/controller.ts) performs an ordinary memory check, stack setup, BIOS video setup, resource loading, display-memory copying, and platform initialization, followed by a direct jump to `0000:0526`. No whole-image decompression loop or transfer from a decompression stub was identified.
- The file has three normal segment-word relocations and no bytes beyond its declared DOS image. Extensive original game code, messages, and tables are directly available in the on-disk image and have already been disassembled without an unpacking derivative.

## Detector compatibility and reproducibility

The official macOS Qt6 arm64 package's DOS framework tries to overwrite a native, read-only `getEntryPointOffset` method. The initial scan reported that framework error and was not accepted as a clean result. The checker uses a separate local database copy and guards that optional JavaScript fallback when the native method already exists. Every packer rule file is verified byte-identical to the shipped database. The corrected scans produce no detector diagnostics, and the positive controls pass.

The tool was downloaded and extracted into `.analysis/tools/`; it was not installed system-wide. With that extracted tool available:

```sh
.analysis/venv/bin/python tools/check_packing.py
```

Alternatively, pass `--diec PATH --database PATH` to the checker. Its compatibility guard is deliberately specific to the verified database and will require review if that framework changes.

The [machine-readable report](verification/packing-check.json) records the detector results, controls, original hash, rule hashes, entry-point facts, and limitations.

This check does not prove that every asset is uncompressed, that no local decoding exists, or that every routine is ordinary unmodified code. The known self-modification, encoded data, and custom stack conventions remain separate reverse-engineering work. They do not by themselves establish whole-executable packing.
