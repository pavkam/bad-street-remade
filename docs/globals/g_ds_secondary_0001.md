# g_ds_secondary_0001

Status: **address candidate; variable boundaries and semantic name unverified**.

Displacement: `0x0001`. Resolution: unresolved_secondary_DS.

Observed access widths: [1] bytes. Indexed-base evidence: True. Candidate overlaps code: False.

Initial bytes at nominated module location: `None` (may be replaced by asset loading or runtime writes).

Adjacent candidates can overlap: byte/word aliases, tables, structures, and self-modifying instruction fields must be reconstructed before declaring JavaScript globals.

## Readers

[legacyCompareSignatureBlocks](../../docs/platform-profiles.md)

## Writers

None identified.

## Every explicit reference

| Function | Site | Assembly | Access | Bytes | Indexed | Resolution |
| --- | --- | --- | --- | --- | --- | --- |
| [legacyCompareSignatureBlocks](../../docs/platform-profiles.md) | `0a97:01c4` | `mov cl, byte ptr [si + 1]` | R | 1 | True | unresolved_secondary_DS |
