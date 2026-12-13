# Input: scans to actor decisions

The numeric addresses and flag contracts below describe the original instructions. Production input selection belongs to [PlayerActor](../../src/game/actors/player.ts); enemy requests belong to their [GameActor](../../src/game/actors/game-actor.ts) instances. These historical interfaces are not runtime command or CPU APIs.

The evidence runs from the port/interrupt boundary into entity decisions:

`8F61 keyboard IRQ / 8C14 joystick → 854A active-low mask → 0086 sampler → 40B3 player/AI command → 4445 entity script`.

These are distinct layers to retain in the port. The keyboard adapter supplies scan events; the recovered sampler and command selector retain the game's rules.

| Bit  | Control | Keyboard scan                |
| ---- | ------- | ---------------------------- |
| `01` | Up      | `48`                         |
| `02` | Down    | `50`                         |
| `04` | Left    | `4B`                         |
| `08` | Right   | `4D`                         |
| `10` | Fire    | `4C` keypad 5, or `1C` Enter |

[keyboardInterruptHandler](../../src/game/input/keyboard.ts) clears the corresponding bit on make and sets it on break. It uses CS-relative globals, so interrupted DS does not matter. Model `FD` uses incoming AL instead of reading port `60`; `FF`, and model-FD `55`, reset the mask. The handler then chains the old INT09 vector. Two fire keys alias one bit: releasing either releases that bit even if the other is held.

[readActiveControls](../../src/game/input/controls.ts) inverts/masks the low five bits and saves identical positive masks at `7571/7572`. It inserts current fire into bit 7 of `756F/7570` by rotating through carry. Final flags come from the first rotate: CF is that history's old bit 0. [readFireHistory](../../src/game/input/controls.ts) ORs histories; its sign flag is the current-fire result. A JavaScript function returning only a Boolean would lose a live interface.

[classifyDirectionConflict](../../src/game/entities/pool.ts) rejects opposing direction pairs. [PlayerActor.readSelection](../../src/game/actors/player.ts) retains the prior selection after such a conflict and generates attract-demo input when `759D=0`. During fire, facing can exchange left/right bits. `7577` is the player entity slot; `759C` is the player ordinal, 1 or 2. They must remain separate.

Joystick measurement [8C5A](../platform-profiles.md) counts axis-high samples after triggering port `201`. Its initial readiness check is bounded, but the subsequent axis loop has no timeout. Calibration [8C97](../platform-profiles.md) stores X/2 in both axis thresholds, even after shifting Y. Conversion [8C14](../platform-profiles.md) applies those exact thresholds to the same active-low mask.

[pollKeysAndHotkeys](../../src/game/input/keyboard.ts) separately polls and drains the BIOS key queue for menu/hotkey input: lowercase becomes uppercase, extended keys become scan-or-`80`, F1/F2 toggle sound/music, and Ctrl-X exits. It also filters menu digits after keypad scans. Do not collapse buffered BIOS keys and held gameplay controls into a single browser key state.

The [probe report](../verification/semantic-probes.json) covers all keyboard scan bytes on the tested model paths, control masks/history, direction table and controlled joystick conversions. Frozen instruction comparisons cover the original selector/demo paths. Production actor comparisons independently check player decisions, input/demo behavior and complete game scenarios; see [actor verification](../actors.md).
