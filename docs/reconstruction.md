# Reconstruction workflow

Keep address identities until their behavior and shared data are understood. A proposed alias is a claim with evidence and confidence, not a replacement for the original address. All 298 recovered entries now have explicit implementation dispositions. Original addresses remain in contracts and source comments; some raw storage candidates still need narrower role and lifetime evidence.

## Review one routine

1. Open its named TypeScript body and original instruction evidence, using `tools/original_routine.py` for retired assembly. Confirm the body ranges, all entry points, shared tails, and whether the routine uses inline parameters, interrupts, or a custom return convention.
2. Record register, flag, segment, stack, and memory inputs and outputs. `void(void)` in decompiler output often means the tool did not infer the register interface. Flags can be the real return value.
3. Follow each global candidate to its readers and writers. Group byte/word aliases, pointer halves, indexed arrays, and structures before assigning final names. Record state that resides in instruction immediates as well as ordinary data.
4. Resolve the called routines and relevant data tables. Preserve uncertainty rather than filling missing behavior with plausible game logic.
5. Write a literal interpretation and run the original machine instructions with controlled inputs where possible. Keep the evidence and limitations with the function.
6. Only then create its TypeScript equivalent under `src/game/`, or a browser service in `src/game.ts`. Recover the domain meaning and update order. Prefer ordinary TypeScript values over machine bookkeeping. Native randomness, audio and monotonic time intentionally replace the corresponding DOS implementation; retain packed math only where the asset format or game rule requires it.
7. Compare state, memory writes, flags where observable, and adapter events against the original. A function is ported only after the TypeScript implementation exists and the meaningful comparison passes.

## Dependency review sequence

The random routine [sampleBoundedRandom](../src/game/random.ts) is a useful first complete reconstruction because it has a small state surface and a recorded original-instruction probe. Its bound/result byte aliases an input and output, so it also establishes the memory conventions the port must respect.

The input boundary is preserved through input-mask production and consumption through [GameKeyboard.press and GameKeyboard.release](../src/game/input/keyboard.ts) and [readActiveControls](../src/game/input/controls.ts), and the speaker boundary through [programSpeakerDivisor](../src/game/audio/speaker.ts), [silenceSpeaker](../src/game/audio/speaker.ts), and the timer handler [BadstrGame.serviceSoundTimer](../src/game/controller.ts). Their hardware effects define the adapters without requiring invented gameplay.

The resource loader and mode-selected rendering routines now execute in TypeScript. Follow their global readers/writers into the game update functions. Use the call graph to work from understood dependencies into larger routines; retain dispatch blocks inside their original owner unless evidence supports a separate semantic function.

## Recovered indirect control flow

The embedded action callback at `4C8B` uses pointers assembled from the original entity state. Recovery seeds 63 literal script callbacks and preserves their interior entries. The original dispatch tables retain their indices and original byte streams.

Browser key presses and releases update the held controls immediately. Menu polling drains the separate 15-press buffer in order and applies sound and music hotkeys. The original scan table and interrupt delivery remain in the verification fixtures.

Original span-stack and renderer continuations become typed span records and direct BackgroundBands phase methods. Inline operands become arguments; nonlocal returns become typed lifecycle outcomes. The original callback tokens remain in action data and resolve to named closures.

Secondary-segment DOS disk/media routines remain original executable evidence and test-oracle bodies. They are explicitly outside the browser CGA/keyboard profile, rather than translated gameplay. See [platform profiles](platform-profiles.md) and [verification scope](native-translation.md).

## Global-map limitations

The map enumerates explicit displacement candidates in recovered instructions. It does not claim that every global is mapped: pointers, string instructions, `XLAT`, segment changes, external data, dynamic indices, and unclassified code can introduce more. A nonzero indexed displacement can be an addressing bias rather than an array's first byte.

DS-based candidates assume the normal module segment and say so at every reference. CS-based references have an explicit segment. ES/SS-based and pointer-only operands remain visible in each function's memory references and the machine-readable catalogue. Establish their segment state before merging them into a named global.

## Names and durable annotations

Keep migrated contracts and names in [ports.json](../analysis/ports.json), and remaining storage-candidate annotations in [annotations.json](../analysis/annotations.json). Keep detailed research in separate hand-written notes linked from those entries. Generated pages and raw decompiler output are rebuilt; they are not the durable annotation source.

Do not rename a location from one call site alone. Review its writers, readers, widths, and aliases first. Prefer a name that describes established behavior; record alternative interpretations when evidence is incomplete.
