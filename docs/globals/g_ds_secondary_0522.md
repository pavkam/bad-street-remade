# g_ds_secondary_0522

Status: **address candidate; variable boundaries and semantic name unverified**.

Displacement: `0x0522`. Resolution: unresolved_secondary_DS.

Observed access widths: [2] bytes. Indexed-base evidence: False. Candidate overlaps code: False.

Initial bytes at nominated module location: `None` (may be replaced by asset loading or runtime writes).

Adjacent candidates can overlap: byte/word aliases, tables, structures, and self-modifying instruction fields must be reconstructed before declaring JavaScript globals.

## Readers

[legacyDiskBlockVerificationContinuation](../../docs/platform-profiles.md), [legacyConsumeFilenameAndCheckPatchedRecords](../../docs/platform-profiles.md), [legacyVerifyEmbeddedBlocksAndTranslateResult](../../docs/platform-profiles.md)

## Writers

[legacyPreparePatchedDirectoryRecords](../../docs/platform-profiles.md)

## Every explicit reference

| Function | Site | Assembly | Access | Bytes | Indexed | Resolution |
| --- | --- | --- | --- | --- | --- | --- |
| [legacyDiskBlockVerificationContinuation](../../docs/platform-profiles.md) | `0a97:019e` | `mov ax, word ptr [0x522]` | R | 2 | False | unresolved_secondary_DS |
| [legacyConsumeFilenameAndCheckPatchedRecords](../../docs/platform-profiles.md) | `0a97:029d` | `mov ax, word ptr [0x522]` | R | 2 | False | unresolved_secondary_DS |
| [legacyPreparePatchedDirectoryRecords](../../docs/platform-profiles.md) | `0a97:0555` | `mov word ptr [0x522], ax` | W | 2 | False | unresolved_secondary_DS |
| [legacyVerifyEmbeddedBlocksAndTranslateResult](../../docs/platform-profiles.md) | `0a97:05f6` | `mov ax, word ptr [0x522]` | R | 2 | False | unresolved_secondary_DS |
