# Units without slots

## What a slot is today
- Storage from DOS: five records that stay when their unit leaves, with "no role" meaning free, and a roster that maps a slot number to its `Unit`.
- Game rules that only live in the slot number. These decide who acts first, so they decide the order of random draws.

## Proposal
- A unit owns its state. It is made when the unit enters and is gone when it leaves.
- The `Playfield` (the street being played) keeps the list of units that are in it. `Street` stays a plain value.
- `Slots`, `Slot`, `UnitRoster`, `free()`, `PLAYER_SLOT` and `SLOT_COUNT` go. The player is `playfield.player`.
- `partner` and `target` point at a unit, not at a place.
- The cap of five and the room for two become numbers in `src/parameters.ts`.

## Decision 1: the order of play (I recommend keeping it)
- Today the highest place acts first. A unit the street sends takes the lowest free place; a thrown thing takes the highest, and is drawn on top.
- Places have gaps, so a plain list in order of arrival cannot give the same order.
- Keep: each unit holds a turn number from 0 to 4, as a named rule. No tape moves. It is the slot number under an honest name, with no record behind it.
- Drop: units act in order of arrival. Every tape with two enemies draws its random numbers in another order, so the recorded inputs no longer clear their streets.

## Decision 2: what a new unit takes from the one before it (I recommend dropping it)
- A new unit wears the last pose shown in its place until its own shows, and hits are judged by that pose (154 tests moved when this was tried before).
- A thrown thing starts with what the last unit there was seen as; the floor-row mark lags the same way.
- A partner or target that left means whoever took its place.
- After the player dies on street 10 another unit stands in the player's place and is read as the player; the scalper's "met the player" reads the place number.
- Each is a change of play, so each needs your yes, a dated entry in the compatibility results, and a baseline commit of its own that shows which tapes moved.

## Steps, one clean commit each
1. Spike in a fresh worktree: cut each inherited value on its own and count the tapes, pins and journeys that move. You decide with the numbers.
2. A unit owns its state; the playfield keeps the list; the turn number is the only thing left of a slot. Baselines must not move.
3. Readers take units: combat, the status panel, the unit layer, the encounter, the stage loop.
4. The approved departures, one commit and one baseline change each.
5. Tests and tools: about 104 files name slots. The adapters that speak the DOS records keep giving a slot number, read from the turn.

## Before I start
- `src/units` is the units agent's, and it is in there now (the hook rename). I agree the order with it first.
- The main checkout is on `two-voices` with someone's open changes, so I work in a new worktree from `main`.
