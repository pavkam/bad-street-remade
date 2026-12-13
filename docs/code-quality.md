# Code quality and component state

Run `npm run verify` before considering a change complete. It checks TypeScript, ESLint, Prettier, production behavior and the refreshed function catalogue. `npm run lint:fix` applies safe lint fixes; `npm run format` formats maintained files. Original assets, generated evidence and the frozen test reference are excluded from both tools.

## Enforced style

All control-flow bodies use braces, including one-line guards and loops. Blank lines separate declarations from work, control-flow blocks from adjacent statements, imports from code, and final returns from the preceding work. Prettier owns whitespace and line wrapping; ESLint owns structural spacing and correctness.

The lint configuration combines strict type-aware TypeScript rules, stylistic TypeScript rules, JavaScript correctness rules and JSDoc checks. It rejects unsafe values, unchecked non-null assertions, floating or misused promises, incomplete union switches, reassigned parameters, multiple declarations in one statement, implicit coercion, unused code and stale lint suppressions. Warnings fail the check. New exceptions need a concrete reason at the smallest relevant boundary.

Comments should explain contracts, units, ownership, ordering and surprising behavior. Keep original register/stack research in the provenance documents. A comment repeating an assignment adds nothing; a comment explaining why drawing lives changes a bonus-loop count prevents a regression.

## Constants and domain types

- `game-rules.ts` owns entity capacities, action eligibility modes, controls, resource IDs and named sound selections.
- `game/actors/action.ts` defines named spawn behaviors, impact/signal unions and typed actor control.
- `game/actors/` defines actor and family classes that own their rules and generator methods; its cleaned code enforces no magic numbers. All actor kinds use direct native behavior functions.
- `data/actor-animations/` defines typed animation content; actor classes select direct behavior functions. `game/levels/` defines native stage generators with direct effect methods and primitive scheduling signals. Original opcode numbers belong exclusively to offline verification.
- `key-codes.ts` owns physical-key mappings, buffered-key limits and character commands.
- `video-format.ts` owns CGA/EGA modes, dimensions, banks and palette colors. `game/rendering/scene/colors.ts` names the game palette slots; `game/levels/appearance.ts` shares level palettes. Both cleaned modules enforce no magic numbers.
- `timing.ts` owns logical timer constants; `audio/tuning.ts` converts soundtrack pitch to frequency.
- `encoding.ts` owns packed widths and checked array access.
- `data/` separates entity rules, HUD layouts, palettes, sound tables, text cells and scroll timing into semantic constants. There are no production address directories.

Use semantic names for rules and sentinels. A byte mask and an unused-entity marker can have the same numeric value and different meanings. Keep packed-format arithmetic in decoding/storage boundaries. Do not replace an unexplained number with `UNKNOWN_123` and call it understood.

The random, keyboard and clock modules now enforce the no-magic-numbers rule. Extend that scope as each remaining subsystem is decoded and cleaned. The obsolete resource decoder is removed; bitmap and opening-image adapters live at the rendering/format boundary. Some renderer attributes, callback thresholds and sound parameters still need narrower domain meanings; original memory locations have been removed. Those remain an explicit next step; the first cleanup does not finish every constant.

## Component state

The [component rewrite](components.md) replaces the former byte-backed state views. Components own entities, player records, columns/overlays, renderer geometry, sound tracks, voices and high scores. Game instances have independent state. Original-format serialization lives exclusively in offline tools and test fixtures; it is not the authoritative entity or player store.

Use composite records for related values and discriminated unions where the state has established alternatives. Keep numeric counters numeric and document their units and wrap behavior. The original packed score and script formats remain deliberate codecs; uncertain flags and instrument parameters keep neutral names until their consumers establish their meanings.

When extending a component, keep its state with its methods, preserve update order and express original alias effects explicitly. Do not add byte-array facades to the domain API. Keep original comparisons for unchanged contracts and native-service tests for intentionally changed boundaries.

`Facing`, `ActionMode`, native pose/reaction unions and boolean movement direction name established entity states. Do not add an enum for ordinary counts or an unexplained table index. Prefer one position assignment over preserving its high and low bytes, cache an entity record while working on it, and express countdown completion as a boolean result. [Browser and drawing responsibilities](simplification.md) documents the current cleanup.
