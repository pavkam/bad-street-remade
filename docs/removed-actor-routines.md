# Actor routines removed because nothing selects them

Provenance for deletions from `src/game/actors/`. Each entry names the commit, the routines, and the
trace that shows no writer selects them. Restore from the named earlier commit if that trace is ever
shown wrong.

## bf6c726: five combatant routines

Removed: `steppedHitReaction`, `threeFrameWalk`, `finishThreeFrameWalk`, `refreshNearPlayer`,
`oneFramePause`.

Selection sources: their move tables were `COMBAT_MOVES.{steppedHitReaction, threeFrameWalk,
finishThreeFrameWalk}` and `MOVEMENT_MOVES.oneFramePause`; `refreshNearPlayer` had no table (it only
refreshed). The tables are removed with them.

Writers traced, not observed:

1. **TypeScript writers.** At 81df127 each name occurs once as a definition in `combatant.ts` and once
   as a table key (`git grep` over `src`, `tests`, `tools`). No `this.<name>`, `.bind(this.<name>)`,
   `react(create: ...)` or `select(...)` mentions them. There is no string-keyed dispatch in
   `src/game/actors` (`git grep` for `this[...]` finds none) and nothing enumerates the move tables by
   key. A subclass can only select an inherited method by naming it, and none does.
2. **Original writers.** An action routine starts only through an action-script callback word. Tag
   `dos-verification-v1`, `analysis/script-callbacks.json`, lists all 63 callback targets with their
   literal sites. `analysis/typescript-call-graph.json` maps targets to methods through
   `original_entries`: 62 of the 63 targets are covered by other methods, and the 63rd, `0000:5c9b`, is
   the pure comparison `compareEntityCallbackLatchWithOne` (`docs/functions.md` line 193), not a
   routine. The five routines carry `original_entries = []`. No original callback word selects any of
   them. The research called them recovered interior entries (fall-through points inside other
   routines), whose bodies the sibling routines already play inline.

Limit: step 2 relies on the research mapping being complete for callback words (63 static literal
sites). A routine reached through a computed callback would not show there; no computed writer exists
in the TypeScript (step 1), which is where the browser build selects actions.

Restore with `git show 81df127:src/game/actors/combatant.ts`.
