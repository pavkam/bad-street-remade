# Entity state and executable scripts

Five main entities occupy parallel arrays indexed by slot 0..4. Several auxiliary pools have different sizes. The common five-slot index is established by reset, count, allocation, spawn and command routines; it is not inferred just from adjacent addresses.

| Address              | Working role                                           | Evidence                                                          |
| -------------------- | ------------------------------------------------------ | ----------------------------------------------------------------- |
| `75B2`               | Signed role/status; negative is free, role 0 is player | `27D0`, `4C54`, `2819`                                            |
| `75BC / 75C1`        | Low/high X bytes in original integer units             | Spawn doubles position; renderer joins/divides                    |
| `75E4`               | Y coordinate                                           | Spawn, vertical delta and frame consumers                         |
| `75E9 / 7616`        | Facing and direction mask                              | Input conversion, relative movement, action lookup                |
| `75FD`               | Health                                                 | Saturating subtraction; nonpositive health requests death command |
| `7602`               | Asset/actor variant                                    | Asset allocation, type/lane tables; FF unassigned                 |
| `7607`               | Height-derived animation frame                         | `36BA`                                                            |
| `775A / 775F`        | Per-entity script address halves                       | `4445` load/save                                                  |
| `7764 / 7769`        | Script frame selector and duration                     | Compact record decoder `44C7`                                     |
| `776E / 7773 bit7`   | Script loop counter and initialized latch              | `47E3`, `47A9`, `47FC`                                            |
| `77FA / 77FF`        | Single saved script return                             | Call/return opcodes 6A/6B                                         |
| `7809 / 783B / 780E` | Descriptor kind, timeout, timeout/event trigger        | `124D`, `12CD`, spawn/script handlers                             |

[countActiveNonplayerEntities](../../src/game/entities/pool.ts) counts active entities excluding the player slot `7577`. [findFreeEntitySlot](../../src/game/entities/pool.ts) scans for a free slot descending; BL=0 can mean free slot 0 **or failure**, distinguished by SF. [advanceEntityTimeouts](../../src/game/entities/pool.ts) updates eligible timers every 16 prescaler steps. Timer 0 underflows to FF and becomes disabled; prescaler 0 delays the first pass through byte wrap. These were checked with all 32 occupancy combinations.

[initializeEntityFromDescriptor](../../src/game/entities/assets.ts) initializes an entity from descriptor/asset data; role, descriptor kind and asset variant are different fields. Its larger allocation/failure paths are still statically interpreted. Do not invent object fields to hide unknown bytes.

Two interpreters expose much of the game's design:

- [Entity action bytecode](entity-bytecode.md): 31 control commands plus frame/duration/vertical records. Commands select actions, loop/branch, install callbacks, link/spawn actors, change health, award BCD score and request prioritized sound. Compact decoding has exhaustive unprefixed tests; selected small handlers were executed until the next dispatch.
- [Stage spawn bytecode](stage-bytecode.md): 13 commands plus descriptor entries. It controls spawn positions, progress conditions, script pointers, entity triggers and completion markers. Its progress coordinate and whole-stream execution need further validation.

[interpretEntityActions](../../tools/verification/actors/action-reference.ts) reads a near callback pointer using two byte-cursor steps, then falls into [createActionCallbacks](../../tools/verification/actors/callback-bindings-reference.ts). The callback helper restores only CL and BL, keeps callback flags and leaves callback-written high bytes intact. Tests deliberately clobbered registers/flags to verify that interface. The two callback banks [applyEntityScriptCallback](../../tools/verification/actors/action-frames-reference.ts) and [applyEntityScriptCallback](../../tools/verification/actors/action-frames-reference.ts) use CF to select replacement scripts.

Before naming remaining fields, follow both writers and consumers through these interpreters. Locate script roots and literal callback addresses, decode reachable records with byte-wrap/prefix rules, then trace complete entity passes against the original. Collision, asset selection and movement must be established from those paths rather than inferred from conventional game behavior.
