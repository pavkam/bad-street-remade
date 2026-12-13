# g_ds_secondary_0322

Status: **address candidate; variable boundaries and semantic name unverified**.

Displacement: `0x0322`. Resolution: unresolved_secondary_DS.

Observed access widths: [2] bytes. Indexed-base evidence: False. Candidate overlaps code: False.

Initial bytes at nominated module location: `None` (may be replaced by asset loading or runtime writes).

Adjacent candidates can overlap: byte/word aliases, tables, structures, and self-modifying instruction fields must be reconstructed before declaring JavaScript globals.

## Readers

[legacyDiskBlockVerificationContinuation](../../docs/platform-profiles.md), [legacyConsumeFilenameAndCheckPatchedRecords](../../docs/platform-profiles.md), [legacyVerifyEmbeddedBlocksAndTranslateResult](../../docs/platform-profiles.md)

## Writers

[legacyConsumeFilenameAndCheckPatchedRecords](../../docs/platform-profiles.md)

## Every explicit reference

| Function | Site | Assembly | Access | Bytes | Indexed | Resolution |
| --- | --- | --- | --- | --- | --- | --- |
| [legacyDiskBlockVerificationContinuation](../../docs/platform-profiles.md) | `0a97:01a5` | `add ax, word ptr [0x322]` | R | 2 | False | unresolved_secondary_DS |
| [legacyConsumeFilenameAndCheckPatchedRecords](../../docs/platform-profiles.md) | `0a97:0299` | `mov word ptr [0x322], ax` | W | 2 | False | unresolved_secondary_DS |
| [legacyConsumeFilenameAndCheckPatchedRecords](../../docs/platform-profiles.md) | `0a97:02a0` | `add ax, word ptr [0x322]` | R | 2 | False | unresolved_secondary_DS |
| [legacyVerifyEmbeddedBlocksAndTranslateResult](../../docs/platform-profiles.md) | `0a97:05fd` | `add ax, word ptr [0x322]` | R | 2 | False | unresolved_secondary_DS |
