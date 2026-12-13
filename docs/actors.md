# Actor behavior and ownership

The player and 19 stable actor identities live under [game/actors](../src/game/actors). Actor classes contain their behavior methods, decisions and rule operations. There is no `BehaviorActor`, `ActorRules`, command service, numeric command array or separate generator directory. Character and object names now follow the [identified sprite groups](actor-identities.md); numeric content IDs remain stable. Spawn presets describe allocation, not identity.

## Class responsibilities

[Actor](../src/game/actors/actor.ts) owns its existing `Entity` record and animation. `EntityPool` retains the same object for motion, geometry and rendering. [GameActor](../src/game/actors/game-actor.ts) additionally owns its [typed action control](../src/game/actors/action.ts), reactions, repetition budget and suspended generator. Control state belongs to the instance, rather than another parallel entity array. [ActorRoster](../src/game/actors/registry.ts) constructs, prepares and disposes instances on slot reuse/reset. [ActorScheduler](../src/game/actors/scheduler.ts) only preserves descending update order and shared momentum decay.

| Class                                                    | Behavior it owns                                                                                                                                                                                      |
| -------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [PlayerActor](../src/game/actors/player.ts)              | Physical input, demo input, level movesets, player attacks, jumps, damage and death.                                                                                                                  |
| [CombatantActor](../src/game/actors/combatant.ts)        | Shared combat reactions, movement, interaction rules and recovery transitions. Enemy classes contain their own approach, patrol and attack methods and override only response differences.            |
| [EffectActor](../src/game/actors/effect.ts)              | Transient-effect recovery and positioning. Concrete effect classes contain their linked-impact, drift or particle sequences.                                                                          |
| [ThrownObjectActor](../src/game/actors/thrown-object.ts) | Traveling impacts, collectables, bomb fuse, bounce and removal. GrannyPurse, FlyingHeart, InvisibleProjectile and Bomb retain distinct identities while inheriting their identical authored behavior. |
| [ScalperBaseActor](../src/game/actors/scalper-base.ts)   | Patrol, player encounter, drop choice and escape. InvisibleScalper and Scalper share these actual methods.                                                                                            |

Spawn sites pass `SpawnBehavior` names. Interaction definitions use the `Impact` literal union; broadcasts use `ActorSignal`. Each recipient chooses a direct bound method. The behavior name is diagnostic only and never resolves executable code. A pending request holds an already selected behavior and its interrupt/forced eligibility. Death, timeout and suspension are typed control state. There is no command index to increment, decode or look up.

Generators use ordinary calls and `yield* this.walk()` delegation. Effects happen in methods: `yield this.presentFrame(pose)`, `yield this.remove()`, `yield this.refresh()` and `yield this.resume()` return primitive scheduling markers after doing the work. Neither the actor nor [Script](../src/game/scripting.ts) interprets yielded effect objects. [Pose data](../src/data/actor-animations) contains images, timing, displacement, sound and named spawn parameters; broadcasts are code rather than numbers hidden among displacement values.

## Rules preserved explicitly

Always-active reactions run before interruptible reactions. Interruptions retain the actual generator, delegated calls and local progress. Fixed recovery begins with the original neutral resumption selection. The shared repetition budget remains because called/interrupted routines can inherit it. Resumption restores the interrupting request identity alongside the suspended generator, matching the original observable bookkeeping; that identity need not name the generator being resumed. Linked recovery checks depend on this distinction.

Some old action numbers also affected facing at refresh and the linked target's projectile follow-up window. These are explicit `facingOnRefresh` and `allowsLinkedFollowup` policies. Player input remains a physical button set. No synthetic input number is manufactured to express an enemy behavior. `commandRefresh` was always zero at its production writers and is eliminated; selecting facing directly establishes movement direction.

Scalper drops preserve allocation order and the distinction between accepted and initialized allocation. A failed bomb attempt can skip a life attempt; an accepted allocation can block it. Bomb and flying heart remain mutually exclusive. The heart keeps the original collectible reward; the name does not add an extra-life rule. The unused scalper comparison has no consumed result or side effect and is eliminated, with original provenance retained.

The old fixed-size command banks could read into neighboring banks. Those unrelated combinations are not a new public actor API. Effect/scalper action locks still reject combat requests at the interaction boundary; valid authored spawns, combatant responses and signals are verified against frozen behavior. This is not a claim of supporting arbitrary mutated bank indices. Seven recovered interior entries with no authored caller remain real methods in their appropriate families for correspondence; they are not counted as exercised by the authored-choice tests.

Motion, geometry, assets and rendering retain their existing services in this component change. Entity positions, health, collision state and frame selection remain shared structured records. This step does not claim that every remaining field has its final domain name.

## Evidence and verification

[Frozen evidence](../tools/verification/actors) retains original action records, command banks and the independent pre-migration implementation. [Native correspondence](../tools/verification/actors/native-correspondence.json) maps all 142 recovered entry groups to actor methods. Historical entry/frame indices are offline evidence only. Static correspondence does not establish execution coverage.

```sh
npm run test:actors
npm run verify
```

[Authored-choice comparisons](../tests/actor-native.test.mjs) cover 176 distinct choices. [Request comparisons](../tests/actor-actions.test.mjs) compare typed impacts against the frozen implementation across interruptible, forced-only and locked modes, and verify isolated control ownership and linked recovery policies. [Transitions](../tests/actor-transitions.test.mjs) cover interruption/resumption, scalper random branches, timeout and allocation failure. These tests compare action decisions directly, separately from projected legacy RAM.

[Live comparisons](../tests/actor-engine.test.mjs) cover every actor in CGA and EGA plus interruptions; [six transient-animation cases](../tests/actor-game.test.mjs) remain. Scenarios run 240 gameplay frames and compare every presented frame, tick, semantic state, random call and timed sound request. All-stage, original-instruction scene/lifecycle and browser audio tests remain.

[Normalization](../tests/actor-native-state.mjs) excludes the [explicitly listed](../tests/fixtures/actor-retired-controls.json) retired execution/control encodings and unused encounter spawn mirror from historical RAM. New decisions are compared through typed snapshots. One additional byte is the obsolete initialization-command mirror in the renderer's shared tile-cursor high byte; the descriptor byte and all video output remain compared. Movement direction remains compared. No video bytes are masked.

Before/accepted checkpoints live under `.analysis/actor-ownership-2026-10-19`. The [ownership report](verification/actor-ownership.json) records the current verification; [all-actor](verification/actors-all.json) and [direct-effect](verification/direct-scripts.json) reports describe preceding checkpoints. Tested scenarios do not establish every possible playthrough, malformed index, DOS random sequence, electrical waveform or long-run scheduling identity. The rejected broad rewrite remains research only.
