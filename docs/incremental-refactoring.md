# Incremental refactoring

The broad native actor/level/Canvas rewrite was reverted on 2026-10-15. The user reported changed colours, incorrect level openings and death behaviour, simultaneous bomb and extra-life drops, and broken sound. Its passing tests did not cover those regressions adequately.

Production source, tests, tools and configuration were restored from `.analysis/native-composition/before`. The rejected rewrite and its reports are saved under `.analysis/rollback-2026-10-15/rejected-rewrite`; they are research material, not the running game. The restoration manifest is `.analysis/rollback-2026-10-15/rollback.json`.

## One component per step

The first component was Level One's encounter schedule, followed by [each remaining stage variant](levels.md), using generator scripts and the existing actor, rendering, lifecycle and audio implementations. Do not combine an ownership refactor with a new palette, input scheme, timing model or gameplay rule.

Before changing it, capture the component's current outputs and the game paths that use them. Run both implementations with the same input, random choices and clock. Compare frame pixels, game events and sound requests where the component can affect them. Remove the replaced code only after those comparisons pass. Keep a recoverable checkpoint before moving to the next component.

Existing tests remain necessary. They do not replace playing the affected paths or establish parity for paths they never exercise.

## Regression scenarios

| Area             | Required comparison                                                                                              |
| ---------------- | ---------------------------------------------------------------------------------------------------------------- |
| Colours and text | CGA and EGA menu, HUD, glyphs, sprites and city colours                                                          |
| Level openings   | Opening message, background, player position and transition into play                                            |
| Death            | Full death animation, sound, remaining lives, restart and alternating players                                    |
| Drops            | The small bomb-dropping enemy's bomb/extra-life decisions, including the rule that only one drops                |
| Sound            | Requests during actual attacks, hits, drops, death and transitions; compare timing as well as isolated sequences |
| Controls         | Movement and directional attack combinations through the browser                                                 |

Treat old constraints and update ordering as potentially meaningful until their effects are traced. A storage restriction can enforce a visible gameplay rule even when its implementation looks obsolete.

All-stage and per-variant checkpoints are under `.analysis/all-stages-2026-10-19`; `accepted` contains the verified native result. See the [stage verification report](verification/stages.json). The pre-Level-One checkpoint is `.analysis/level-one-2026-10-19/before`; the verified result is `.analysis/level-one-2026-10-19/accepted`. The [verification report](verification/level-one.json) records the tested scope. Finish and verify each following level or actor behaviour separately.

The initial kind-13 actor slice is preserved under `.analysis/actor-speechBubble-2026-10-19`, with its [historical report](verification/actors.json). The subsequent [all-actor migration](actors.md) translates every actor kind and shared recovery into native classes/generators. Checkpoints are under `.analysis/all-actors-2026-10-19`; the frozen pre-migration implementation remains verification-only. Authored command checks, interruption/drop/timeout checks and CGA/EGA live comparisons precede retirement of each remaining script field. The existing rendering, lifecycle, browser and audio implementations are retained.

The direct-effect scripting pass removes yielded level/action request objects and their dispatchers. Level classes execute their own generators and call instance helpers; actor routines call pose/lifecycle methods directly. Primitive scheduling signals retain same-update continuation, next-update pauses, method-owned retry closures and loop replies. Checkpoints live under `.analysis/direct-script-effects-2026-10-19`; before/after comparisons retain all existing actor, stage, scene, lifecycle and audio scenarios.
