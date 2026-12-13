# g_ds_secondary_0651

Status: **address candidate; variable boundaries and semantic name unverified**.

Displacement: `0x0651`. Resolution: unresolved_secondary_DS.

Observed access widths: [1] bytes. Indexed-base evidence: True. Candidate overlaps code: False.

Initial bytes at nominated module location: `None` (may be replaced by asset loading or runtime writes).

Adjacent candidates can overlap: byte/word aliases, tables, structures, and self-modifying instruction fields must be reconstructed before declaring JavaScript globals.

## Readers

[legacyTranslateVerificationCode](../../docs/platform-profiles.md)

## Writers

None identified.

## Every explicit reference

| Function | Site | Assembly | Access | Bytes | Indexed | Resolution |
| --- | --- | --- | --- | --- | --- | --- |
| [legacyTranslateVerificationCode](../../docs/platform-profiles.md) | `0a97:0634` | `mov al, byte ptr [bx + 0x651]` | R | 1 | True | unresolved_secondary_DS |
