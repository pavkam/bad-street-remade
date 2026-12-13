# g_ds_secondary_0002

Status: **address candidate; variable boundaries and semantic name unverified**.

Displacement: `0x0002`. Resolution: unresolved_secondary_DS.

Observed access widths: [1, 2] bytes. Indexed-base evidence: True. Candidate overlaps code: False.

Initial bytes at nominated module location: `None` (may be replaced by asset loading or runtime writes).

Adjacent candidates can overlap: byte/word aliases, tables, structures, and self-modifying instruction fields must be reconstructed before declaring JavaScript globals.

## Readers

[legacyInvokeBiosSectorRead](../../docs/platform-profiles.md), [legacyInvokeBiosSectorWrite](../../docs/platform-profiles.md), [legacyCompareSignatureBlocks](../../docs/platform-profiles.md), [legacyChainBiosDiskInterrupt](../../docs/platform-profiles.md), [legacyChainDosInterrupt](../../docs/platform-profiles.md)

## Writers

None identified.

## Every explicit reference

| Function | Site | Assembly | Access | Bytes | Indexed | Resolution |
| --- | --- | --- | --- | --- | --- | --- |
| [legacyInvokeBiosSectorRead](../../docs/platform-profiles.md) | `0a97:006b` | `push word ptr [bx + 2]` | R | 2 | True | unresolved_secondary_DS |
| [legacyInvokeBiosSectorWrite](../../docs/platform-profiles.md) | `0a97:0091` | `push word ptr [bx + 2]` | R | 2 | True | unresolved_secondary_DS |
| [legacyCompareSignatureBlocks](../../docs/platform-profiles.md) | `0a97:01ce` | `mov cl, byte ptr [si + 2]` | R | 1 | True | unresolved_secondary_DS |
| [legacyChainBiosDiskInterrupt](../../docs/platform-profiles.md) | `0a97:023d` | `push word ptr [bx + 2]` | R | 2 | True | unresolved_secondary_DS |
| [legacyChainDosInterrupt](../../docs/platform-profiles.md) | `0a97:02a9` | `push word ptr [bx + 2]` | R | 2 | True | unresolved_secondary_DS |
