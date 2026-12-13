# Game state and original storage evidence

[GameComponents](../src/game/components.ts) assembles classes that own their values and behavior. Entities, sound tracks, background columns, player records and high scores use composite types. The [original-format codec](../tools/verification/data-codecs/original-components.ts) records encoding and alias correspondence; it does not supply byte/word field objects to game code. [Component layout](../analysis/component-layout.json) maps the current owned values to original evidence.

[Static catalogue](../decompiled/catalogue.json) retains readers/writers and access evidence for 852 original displacement candidates. A displacement candidate is not necessarily an independent global or an array beginning; indexed biases, overlapping widths and instruction writes need context. Actor program and asset encodings remain at their documented boundaries. Stage programs are native generators; original stage-table formats are verification only. Unmapped static displacement candidates remain evidence, not invented component fields.

| Original candidate | Current meaning / evidence | Widths | Readers | Writers | Disposition |
| --- | --- | --- | --- | --- | --- |
| `g_0000_7548` | [original renderer workspace: tileCursor](../tools/verification/data-codecs/original-components.ts) | 1, 2 | 17 | 23 | original-format-evidence |
| `g_0000_7544` | [original renderer workspace: sourceOrOverlay](../tools/verification/data-codecs/original-components.ts) | 1, 2 | 21 | 25 | original-format-evidence |
| `g_0000_7545` | [original candidate](globals/g_0000_7545.md) | 1 | 4 | 9 | analysis candidate |
| `g_0000_7546` | [original candidate](globals/g_0000_7546.md) | 1, 2 | 7 | 7 | analysis candidate |
| `g_0000_7549` | [original candidate](globals/g_0000_7549.md) | 1 | 8 | 18 | analysis candidate |
| `g_0000_7542` | [rngState](../tools/verification/data-codecs/original-components.ts) | 1 | 1 | 2 | original-format-evidence |
| `g_0000_7543` | [randomBoundOrResult](../tools/verification/data-codecs/original-components.ts) | 1 | 3 | 6 | original-format-evidence |
| `g_0000_759e` | [input.inputDeviceChoice](../src/game/input/controls.ts) | 1 | 2 | 2 | component-field |
| `g_0000_854a` | [input.activeLowControls](../src/game/input/controls.ts) | 1 | 2 | 4 | component-field |
| `g_0000_7571` | [requiredAt(input.players, 0).controls](../src/game/input/controls.ts) | 1 | 1 | 1 | component-field |
| `g_0000_756f` | [requiredAt(input.players, 0).fireHistory](../src/game/input/controls.ts) | 1 | 3 | 0 | component-field |
| `g_0000_7572` | [requiredAt(input.players, 1).controls](../src/game/input/controls.ts) | 1 | 0 | 1 | component-field |
| `g_0000_7570` | [requiredAt(input.players, 1).fireHistory](../src/game/input/controls.ts) | 1 | 3 | 0 | component-field |
| `g_0000_855a` | [original candidate](globals/g_0000_855a.md) | 1 | 2 | 2 | analysis candidate |
| `g_0000_8516` | [renderer.rendererModeFlags](../src/game/rendering/scene/renderer.ts) | 1 | 1 | 4 | component-field |
| `g_0000_854c` | [original candidate](globals/g_0000_854c.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_854d` | [original candidate](globals/g_0000_854d.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_8510` | [renderer.rendererActiveRegions](../src/game/rendering/scene/renderer.ts) | 1 | 0 | 5 | component-field |
| `g_0000_851b` | [original candidate](globals/g_0000_851b.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_851a` | [original candidate](globals/g_0000_851a.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_8515` | [renderer.rendererControl](../src/game/rendering/scene/renderer.ts) | 1 | 1 | 4 | component-field |
| `g_0000_8524` | [original candidate](globals/g_0000_8524.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_8523` | [original candidate](globals/g_0000_8523.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_8513` | [renderer.rendererDirtyRegions](../src/game/rendering/scene/renderer.ts) | 1 | 1 | 3 | component-field |
| `g_0000_8512` | [original candidate](globals/g_0000_8512.md) | 1 | 1 | 8 | analysis candidate |
| `g_0000_02d9` | [original candidate](globals/g_0000_02d9.md) | 1 | 1 | 2 | analysis candidate |
| `g_0000_855b` | [BackgroundBands phase method](../docs/typescript-architecture.md) | 1, 2 | 1 | 9 | execution-plumbing-eliminated |
| `g_0000_02ea` | [original candidate](globals/g_0000_02ea.md) | 1, 2 | 1 | 2 | analysis candidate |
| `g_0000_02d5` | [original candidate](globals/g_0000_02d5.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_02ec` | [original candidate](globals/g_0000_02ec.md) | 2 | 1 | 0 | analysis candidate |
| `g_0000_0168` | [original candidate](globals/g_0000_0168.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_016e` | [original candidate](globals/g_0000_016e.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_d7fc` | [original candidate](globals/g_0000_d7fc.md) | 1 | 0 | 4 | analysis candidate |
| `g_0000_0173` | [original candidate](globals/g_0000_0173.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_d7fd` | [original candidate](globals/g_0000_d7fd.md) | 1 | 0 | 4 | analysis candidate |
| `g_0000_0178` | [original candidate](globals/g_0000_0178.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_d7fe` | [original candidate](globals/g_0000_d7fe.md) | 1 | 0 | 4 | analysis candidate |
| `g_0000_017d` | [original candidate](globals/g_0000_017d.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_d7ff` | [original candidate](globals/g_0000_d7ff.md) | 1 | 0 | 4 | analysis candidate |
| `g_0000_02d6` | [original candidate](globals/g_0000_02d6.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_02ee` | [original candidate](globals/g_0000_02ee.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_02ef` | [original candidate](globals/g_0000_02ef.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_855c` | [original candidate](globals/g_0000_855c.md) | 1 | 0 | 6 | analysis candidate |
| `g_0000_8509` | [original candidate](globals/g_0000_8509.md) | 1 | 0 | 2 | analysis candidate |
| `g_0000_850b` | [original candidate](globals/g_0000_850b.md) | 1 | 0 | 2 | analysis candidate |
| `g_0000_850d` | [original candidate](globals/g_0000_850d.md) | 1 | 0 | 2 | analysis candidate |
| `g_0000_850f` | [original candidate](globals/g_0000_850f.md) | 1 | 0 | 2 | analysis candidate |
| `g_0000_016a` | [original candidate](globals/g_0000_016a.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_017f` | [original candidate](globals/g_0000_017f.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_0184` | [original candidate](globals/g_0000_0184.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_8508` | [original candidate](globals/g_0000_8508.md) | 1 | 0 | 2 | analysis candidate |
| `g_0000_0189` | [original candidate](globals/g_0000_0189.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_018e` | [original candidate](globals/g_0000_018e.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_850a` | [original candidate](globals/g_0000_850a.md) | 1 | 0 | 2 | analysis candidate |
| `g_0000_0193` | [original candidate](globals/g_0000_0193.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_0198` | [original candidate](globals/g_0000_0198.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_850c` | [original candidate](globals/g_0000_850c.md) | 1 | 0 | 2 | analysis candidate |
| `g_0000_019d` | [original candidate](globals/g_0000_019d.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_01a2` | [original candidate](globals/g_0000_01a2.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_850e` | [original candidate](globals/g_0000_850e.md) | 1 | 0 | 2 | analysis candidate |
| `g_0000_02d7` | [original candidate](globals/g_0000_02d7.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_02f2` | [original candidate](globals/g_0000_02f2.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_02f3` | [original candidate](globals/g_0000_02f3.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_766b` | [original candidate](globals/g_0000_766b.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_8529` | [original candidate](globals/g_0000_8529.md) | 1 | 0 | 2 | analysis candidate |
| `g_0000_766c` | [original candidate](globals/g_0000_766c.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_852a` | [original candidate](globals/g_0000_852a.md) | 1 | 0 | 2 | analysis candidate |
| `g_0000_766d` | [original candidate](globals/g_0000_766d.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_852b` | [original candidate](globals/g_0000_852b.md) | 1 | 0 | 2 | analysis candidate |
| `g_0000_766e` | [original candidate](globals/g_0000_766e.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_852c` | [original candidate](globals/g_0000_852c.md) | 1 | 0 | 2 | analysis candidate |
| `g_0000_016c` | [original candidate](globals/g_0000_016c.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_01a4` | [original candidate](globals/g_0000_01a4.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_01a9` | [original candidate](globals/g_0000_01a9.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_01ae` | [original candidate](globals/g_0000_01ae.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_01b3` | [original candidate](globals/g_0000_01b3.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_02d8` | [original candidate](globals/g_0000_02d8.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_02f6` | [original candidate](globals/g_0000_02f6.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_02f7` | [original candidate](globals/g_0000_02f7.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_7551` | [original candidate](globals/g_0000_7551.md) | 1 | 3 | 2 | analysis candidate |
| `g_0000_7626` | [renderer.rendererResponseCount](../src/game/rendering/scene/renderer.ts) | 1 | 5 | 7 | component-field |
| `g_0000_8514` | [renderer.rendererPhaseAndFlags](../src/game/rendering/scene/renderer.ts) | 1 | 6 | 4 | component-field |
| `g_0000_7627` | [renderer.rendererResponsePhase](../src/game/rendering/scene/renderer.ts) | 1 | 2 | 1 | component-field |
| `g_0000_7657` | [original candidate](globals/g_0000_7657.md) | 1 | 2 | 0 | analysis candidate |
| `g_0000_7667` | [original candidate](globals/g_0000_7667.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_7668` | [original candidate](globals/g_0000_7668.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_7659` | [original candidate](globals/g_0000_7659.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_7669` | [original candidate](globals/g_0000_7669.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_766a` | [original candidate](globals/g_0000_766a.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_76d5` | [original candidate](globals/g_0000_76d5.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_76d6` | [original candidate](globals/g_0000_76d6.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_76d7` | [original candidate](globals/g_0000_76d7.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_76bf` | [original candidate](globals/g_0000_76bf.md) | 1 | 1 | 2 | analysis candidate |
| `g_0000_76c2` | [original candidate](globals/g_0000_76c2.md) | 1 | 2 | 1 | analysis candidate |
| `g_0000_76c1` | [original candidate](globals/g_0000_76c1.md) | 1 | 2 | 1 | analysis candidate |
| `g_0000_76c0` | [original candidate](globals/g_0000_76c0.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_02dc` | [original candidate](globals/g_0000_02dc.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_02da` | [original candidate](globals/g_0000_02da.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_02db` | [original candidate](globals/g_0000_02db.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_033b` | [original candidate](globals/g_0000_033b.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_76c3` | [original candidate](globals/g_0000_76c3.md) | 1 | 2 | 1 | analysis candidate |
| `g_0000_8502` | [original candidate](globals/g_0000_8502.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_8504` | [original candidate](globals/g_0000_8504.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_8506` | [original candidate](globals/g_0000_8506.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_76a7` | [original candidate](globals/g_0000_76a7.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_04e2` | [original candidate](globals/g_0000_04e2.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_76a8` | [original candidate](globals/g_0000_76a8.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_04e7` | [original candidate](globals/g_0000_04e7.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_76a9` | [original candidate](globals/g_0000_76a9.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_04ec` | [original candidate](globals/g_0000_04ec.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_76aa` | [original candidate](globals/g_0000_76aa.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_04ee` | [original candidate](globals/g_0000_04ee.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_76ab` | [original candidate](globals/g_0000_76ab.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_04f3` | [original candidate](globals/g_0000_04f3.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_76ac` | [original candidate](globals/g_0000_76ac.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_04f8` | [original candidate](globals/g_0000_04f8.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_76b1` | [original candidate](globals/g_0000_76b1.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_76b9` | [original candidate](globals/g_0000_76b9.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_76b2` | [original candidate](globals/g_0000_76b2.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_76ba` | [original candidate](globals/g_0000_76ba.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_76b3` | [original candidate](globals/g_0000_76b3.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_76bb` | [original candidate](globals/g_0000_76bb.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_76b4` | [original candidate](globals/g_0000_76b4.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_76bc` | [original candidate](globals/g_0000_76bc.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_76b5` | [original candidate](globals/g_0000_76b5.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_76cc` | [original candidate](globals/g_0000_76cc.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_76b6` | [original candidate](globals/g_0000_76b6.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_76cd` | [original candidate](globals/g_0000_76cd.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_76b7` | [original candidate](globals/g_0000_76b7.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_76ce` | [original candidate](globals/g_0000_76ce.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_76b8` | [original candidate](globals/g_0000_76b8.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_76cf` | [original candidate](globals/g_0000_76cf.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_02eb` | [original candidate](globals/g_0000_02eb.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_8503` | [original candidate](globals/g_0000_8503.md) | 1 | 0 | 2 | analysis candidate |
| `g_0000_8505` | [original candidate](globals/g_0000_8505.md) | 1 | 0 | 2 | analysis candidate |
| `g_0000_8507` | [original candidate](globals/g_0000_8507.md) | 1 | 0 | 2 | analysis candidate |
| `g_0000_76ad` | [original candidate](globals/g_0000_76ad.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_76c4` | [original candidate](globals/g_0000_76c4.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_76ae` | [original candidate](globals/g_0000_76ae.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_76c5` | [original candidate](globals/g_0000_76c5.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_76af` | [original candidate](globals/g_0000_76af.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_76c6` | [original candidate](globals/g_0000_76c6.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_76b0` | [original candidate](globals/g_0000_76b0.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_76c7` | [original candidate](globals/g_0000_76c7.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_76a3` | [original candidate](globals/g_0000_76a3.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_d7f8` | [original candidate](globals/g_0000_d7f8.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_76dc` | [original candidate](globals/g_0000_76dc.md) | 1 | 2 | 1 | analysis candidate |
| `g_0000_8500` | [original candidate](globals/g_0000_8500.md) | 1 | 2 | 2 | analysis candidate |
| `g_0000_76dd` | [original candidate](globals/g_0000_76dd.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_8501` | [original candidate](globals/g_0000_8501.md) | 1 | 3 | 2 | analysis candidate |
| `g_0000_76d4` | [original candidate](globals/g_0000_76d4.md) | 1 | 3 | 1 | analysis candidate |
| `g_0000_76a4` | [original candidate](globals/g_0000_76a4.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_d7f9` | [original candidate](globals/g_0000_d7f9.md) | 1 | 0 | 3 | analysis candidate |
| `g_0000_76a5` | [original candidate](globals/g_0000_76a5.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_d7fa` | [original candidate](globals/g_0000_d7fa.md) | 1 | 0 | 3 | analysis candidate |
| `g_0000_76a6` | [original candidate](globals/g_0000_76a6.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_d7fb` | [original candidate](globals/g_0000_d7fb.md) | 1 | 0 | 3 | analysis candidate |
| `g_0000_02f0` | [original candidate](globals/g_0000_02f0.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_02f1` | [original candidate](globals/g_0000_02f1.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_02f4` | [original candidate](globals/g_0000_02f4.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_02f5` | [original candidate](globals/g_0000_02f5.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_0524` | [original candidate](globals/g_0000_0524.md) | 2 | 1 | 1 | analysis candidate |
| `g_0000_8558` | [original candidate](globals/g_0000_8558.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_8559` | [original candidate](globals/g_0000_8559.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_8519` | [original candidate](globals/g_0000_8519.md) | 1 | 0 | 2 | analysis candidate |
| `g_0000_8511` | [renderer.rendererFlags](../src/game/rendering/scene/renderer.ts) | 1 | 5 | 2 | component-field |
| `g_0000_7540` | [original renderer workspace: tileIndex](../tools/verification/data-codecs/original-components.ts) | 1, 2 | 3 | 4 | original-format-evidence |
| `g_0000_7631` | [audio.soundSequence](../src/game/audio/tracks.ts) | 1 | 5 | 7 | component-field |
| `g_0000_7629` | [renderer.sceneCallbackFlag](../src/game/rendering/scene/renderer.ts) | 1 | 3 | 5 | component-field |
| `g_0000_762f` | [original candidate](globals/g_0000_762f.md) | 1 | 2 | 2 | analysis candidate |
| `g_0000_7589` | [session.active.variant](../src/game/session/players.ts) | 1 | 10 | 4 | component-field |
| `g_0000_759d` | [session.playerCount](../src/game/session/players.ts) | 1 | 13 | 2 | component-field |
| `g_0000_7598` | [session.active.completionCountdown](../src/game/session/players.ts) | 1 | 3 | 5 | component-field |
| `g_0000_762e` | [session.active.progress](../src/game/session/players.ts) | 1 | 2 | 3 | component-field |
| `g_0000_1033` | [original candidate](globals/g_0000_1033.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_758c` | [original candidate](globals/g_0000_758c.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_103d` | [original candidate](globals/g_0000_103d.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_758d` | [original candidate](globals/g_0000_758d.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_1047` | [original candidate](globals/g_0000_1047.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_1029` | [original candidate](globals/g_0000_1029.md) | 1 | 5 | 3 | analysis candidate |
| `g_0000_7555` | [original candidate](globals/g_0000_7555.md) | 1 | 3 | 4 | analysis candidate |
| `g_0000_756e` | [original candidate](globals/g_0000_756e.md) | 1 | 4 | 3 | analysis candidate |
| `g_0000_7577` | [entities.playerEntitySlot](../src/game/entities/pool.ts) | 1 | 27 | 2 | component-field |
| `g_0000_75b2` | [requiredAt(entities.items, index).role](../src/game/entities/pool.ts) | 1 | 22 | 5 | component-field |
| `g_0000_7599` | [session.active.lives](../src/game/session/players.ts) | 1 | 4 | 4 | component-field |
| `g_0000_7588` | [original candidate](globals/g_0000_7588.md) | 1 | 2 | 4 | analysis candidate |
| `g_0000_7597` | [original candidate](globals/g_0000_7597.md) | 1 | 1 | 2 | analysis candidate |
| `g_0000_7620` | [original candidate](globals/g_0000_7620.md) | 1 | 5 | 4 | analysis candidate |
| `g_0000_75d0` | [requiredAt(entities.items, index).motionPhase](../src/game/entities/pool.ts) | 1 | 2 | 7 | component-field |
| `g_0000_7622` | [original candidate](globals/g_0000_7622.md) | 1 | 2 | 2 | analysis candidate |
| `g_0000_7556` | [requiredAt(session.active.score, index)](../src/game/session/players.ts) | 1 | 5 | 7 | component-field |
| `g_0000_7557` | [original candidate](globals/g_0000_7557.md) | 1 | 4 | 7 | analysis candidate |
| `g_0000_7558` | [original candidate](globals/g_0000_7558.md) | 1 | 4 | 7 | analysis candidate |
| `g_0000_754c` | [original renderer workspace: temporaryValues](../tools/verification/data-codecs/original-components.ts) | 1 | 6 | 8 | original-format-evidence |
| `g_0000_0790` | [original candidate](globals/g_0000_0790.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_75af` | [requiredAt(session.timeDigits, index)](../src/game/session/players.ts) | 1 | 5 | 3 | component-field |
| `g_0000_079b` | [original candidate](globals/g_0000_079b.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_75b0` | [original candidate](globals/g_0000_75b0.md) | 1 | 4 | 2 | analysis candidate |
| `g_0000_75b1` | [original candidate](globals/g_0000_75b1.md) | 1 | 2 | 2 | analysis candidate |
| `g_0000_07a6` | [original candidate](globals/g_0000_07a6.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_759c` | [session.activePlayerOrdinal](../src/game/session/players.ts) | 1 | 6 | 2 | component-field |
| `g_0000_0ff8` | [original candidate](globals/g_0000_0ff8.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_0814` | [original candidate](globals/g_0000_0814.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_0815` | [original candidate](globals/g_0000_0815.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_75a5` | [session.alternate.lives](../src/game/session/players.ts) | 1 | 1 | 2 | component-field |
| `g_0000_7860` | [requiredAt(session.active.spawnMemory, index)](../src/game/session/players.ts) | 1 | 1 | 2 | component-field |
| `g_0000_7874` | [requiredAt(session.alternate.spawnMemory, index)](../src/game/session/players.ts) | 1 | 1 | 2 | component-field |
| `g_0000_75a0` | [original candidate](globals/g_0000_75a0.md) | 1 | 5 | 4 | analysis candidate |
| `g_0000_75a1` | [original candidate](globals/g_0000_75a1.md) | 1 | 1 | 2 | analysis candidate |
| `g_0000_762b` | [original candidate](globals/g_0000_762b.md) | 1 | 2 | 3 | analysis candidate |
| `g_0000_762c` | [original candidate](globals/g_0000_762c.md) | 1 | 1 | 2 | analysis candidate |
| `g_0000_75a9` | [original candidate](globals/g_0000_75a9.md) | 1 | 1 | 3 | analysis candidate |
| `g_0000_75a4` | [original candidate](globals/g_0000_75a4.md) | 1 | 1 | 2 | analysis candidate |
| `g_0000_7621` | [original candidate](globals/g_0000_7621.md) | 1 | 1 | 2 | analysis candidate |
| `g_0000_1028` | [original candidate](globals/g_0000_1028.md) | 1 | 4 | 3 | analysis candidate |
| `g_0000_75a2` | [original candidate](globals/g_0000_75a2.md) | 1 | 1 | 2 | analysis candidate |
| `g_0000_75a3` | [original candidate](globals/g_0000_75a3.md) | 1 | 1 | 2 | analysis candidate |
| `g_0000_75aa` | [original candidate](globals/g_0000_75aa.md) | 1 | 1 | 2 | analysis candidate |
| `g_0000_75a6` | [requiredAt(session.alternate.score, index)](../src/game/session/players.ts) | 1 | 1 | 2 | component-field |
| `g_0000_75a7` | [original candidate](globals/g_0000_75a7.md) | 1 | 1 | 2 | analysis candidate |
| `g_0000_75a8` | [original candidate](globals/g_0000_75a8.md) | 1 | 1 | 2 | analysis candidate |
| `g_0000_0912` | [original candidate](globals/g_0000_0912.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_76d8` | [requiredAt(entities.laneBaselines, index)](../src/game/entities/pool.ts) | 1 | 3 | 1 | component-field |
| `g_0000_762a` | [session.stageTimerTickCountdown](../src/game/session/players.ts) | 1 | 2 | 2 | component-field |
| `g_0000_75fd` | [requiredAt(entities.items, index).health](../src/game/entities/pool.ts) | 1 | 8 | 4 | component-field |
| `g_0000_d413` | [original candidate](globals/g_0000_d413.md) | 1 | 2 | 1 | analysis candidate |
| `g_0000_09ea` | [original candidate](globals/g_0000_09ea.md) | 1 | 1 | 2 | analysis candidate |
| `g_0000_e813` | [original candidate](globals/g_0000_e813.md) | 1 | 1 | 2 | analysis candidate |
| `g_0000_09ff` | [original candidate](globals/g_0000_09ff.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_7590` | [original candidate](globals/g_0000_7590.md) | 1 | 1 | 3 | analysis candidate |
| `g_0000_0a18` | [original candidate](globals/g_0000_0a18.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_7602` | [requiredAt(entities.items, index).assetVariant](../src/game/entities/pool.ts) | 1 | 18 | 5 | component-field |
| `g_0000_7591` | [original candidate](globals/g_0000_7591.md) | 1 | 1 | 2 | analysis candidate |
| `g_0000_7592` | [original candidate](globals/g_0000_7592.md) | 1 | 1 | 2 | analysis candidate |
| `g_0000_d400` | [original candidate](globals/g_0000_d400.md) | 1 | 0 | 3 | analysis candidate |
| `g_0000_e800` | [original candidate](globals/g_0000_e800.md) | 1 | 0 | 3 | analysis candidate |
| `g_0000_d5f9` | [original candidate](globals/g_0000_d5f9.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_0c19` | [original candidate](globals/g_0000_0c19.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_0c59` | [original candidate](globals/g_0000_0c59.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_d3ff` | [original candidate](globals/g_0000_d3ff.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_0c5a` | [original candidate](globals/g_0000_0c5a.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_1026` | [original candidate](globals/g_0000_1026.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_1025` | [original candidate](globals/g_0000_1025.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_2328` | [highScores.entries](../src/game/session/high-scores.ts) | 1 | 2 | 1 | component-field |
| `g_0000_2329` | [original candidate](globals/g_0000_2329.md) | 1 | 2 | 1 | analysis candidate |
| `g_0000_232a` | [original candidate](globals/g_0000_232a.md) | 1 | 2 | 1 | analysis candidate |
| `g_0000_232b` | [original candidate](globals/g_0000_232b.md) | 1 | 2 | 3 | analysis candidate |
| `g_0000_0ff0` | [original candidate](globals/g_0000_0ff0.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_232c` | [original candidate](globals/g_0000_232c.md) | 1 | 2 | 1 | analysis candidate |
| `g_0000_0ff1` | [original candidate](globals/g_0000_0ff1.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_232d` | [original candidate](globals/g_0000_232d.md) | 1 | 2 | 1 | analysis candidate |
| `g_0000_0ff2` | [original candidate](globals/g_0000_0ff2.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_758a` | [original candidate](globals/g_0000_758a.md) | 1 | 1 | 2 | analysis candidate |
| `g_0000_7625` | [session.savedPlayerCountBeforeDemo](../src/game/session/players.ts) | 1 | 1 | 1 | component-field |
| `g_0000_7630` | [original candidate](globals/g_0000_7630.md) | 1 | 2 | 2 | analysis candidate |
| `g_0000_0f3b` | [original candidate](globals/g_0000_0f3b.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_e8c8` | [original candidate](globals/g_0000_e8c8.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_e8f0` | [original candidate](globals/g_0000_e8f0.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_0f40` | [original candidate](globals/g_0000_0f40.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_0f48` | [original candidate](globals/g_0000_0f48.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_1057` | [original candidate](globals/g_0000_1057.md) | 1 | 1 | 2 | analysis candidate |
| `g_0000_1052` | [original candidate](globals/g_0000_1052.md) | 1 | 2 | 2 | analysis candidate |
| `g_0000_7593` | [native level generator continuation; original cursor exists only in verification](../docs/typescript-architecture.md) | 1, 2 | 2 | 3 | execution-plumbing-eliminated |
| `g_0000_1056` | [original candidate](globals/g_0000_1056.md) | 1 | 1 | 2 | analysis candidate |
| `g_0000_1055` | [original candidate](globals/g_0000_1055.md) | 1 | 1 | 2 | analysis candidate |
| `g_0000_7594` | [original candidate](globals/g_0000_7594.md) | 1 | 1 | 3 | analysis candidate |
| `g_0000_10eb` | [original candidate](globals/g_0000_10eb.md) | 2 | 1 | 0 | analysis candidate |
| `g_0000_7564` | [background.worldColumn](../src/game/world/background.ts) | 1 | 5 | 3 | component-field |
| `g_0000_1125` | [original candidate](globals/g_0000_1125.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_1053` | [original candidate](globals/g_0000_1053.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_1054` | [original candidate](globals/g_0000_1054.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_780e` | [requiredAt(entities.items, index).timeoutTrigger](../src/game/entities/pool.ts) | 1 | 2 | 4 | component-field |
| `g_0000_7809` | [requiredAt(entities.items, index).descriptorKind](../src/game/entities/pool.ts) | 1 | 2 | 1 | component-field |
| `g_0000_754b` | [original candidate](globals/g_0000_754b.md) | 1 | 3 | 4 | analysis candidate |
| `g_0000_754a` | [original renderer workspace: cursorCopy](../tools/verification/data-codecs/original-components.ts) | 1, 2 | 6 | 6 | original-format-evidence |
| `g_0000_1301` | [entities.timeoutPrescaler](../src/game/entities/pool.ts) | 1 | 1 | 1 | component-field |
| `g_0000_783b` | [requiredAt(entities.items, index).timeout](../src/game/entities/pool.ts) | 1 | 1 | 2 | component-field |
| `g_0000_1353` | [original candidate](globals/g_0000_1353.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_135e` | [original candidate](globals/g_0000_135e.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_1378` | [original candidate](globals/g_0000_1378.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_1379` | [original candidate](globals/g_0000_1379.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_1856` | [original candidate](globals/g_0000_1856.md) | 1 | 0 | 2 | analysis candidate |
| `g_0000_75ae` | [original candidate](globals/g_0000_75ae.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_7553` | [background.cameraScrollStep](../src/game/world/background.ts) | 1 | 2 | 4 | component-field |
| `g_0000_7554` | [original candidate](globals/g_0000_7554.md) | 1 | 1 | 2 | analysis candidate |
| `g_0000_7563` | [original candidate](globals/g_0000_7563.md) | 1 | 1 | 2 | analysis candidate |
| `g_0000_7565` | [original candidate](globals/g_0000_7565.md) | 1 | 1 | 2 | analysis candidate |
| `g_0000_7550` | [background.cameraTilePhase](../src/game/world/background.ts) | 1 | 3 | 2 | component-field |
| `g_0000_758b` | [original candidate](globals/g_0000_758b.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_8520` | [original candidate](globals/g_0000_8520.md) | 1 | 1 | 3 | analysis candidate |
| `g_0000_8521` | [original candidate](globals/g_0000_8521.md) | 1 | 1 | 3 | analysis candidate |
| `g_0000_7586` | [original candidate](globals/g_0000_7586.md) | 1 | 1 | 3 | analysis candidate |
| `g_0000_851e` | [original candidate](globals/g_0000_851e.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_173a` | [original candidate](globals/g_0000_173a.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_764d` | [original candidate](globals/g_0000_764d.md) | 1 | 1 | 3 | analysis candidate |
| `g_0000_766f` | [original candidate](globals/g_0000_766f.md) | 1 | 1 | 3 | analysis candidate |
| `g_0000_e878` | [original candidate](globals/g_0000_e878.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_d478` | [original candidate](globals/g_0000_d478.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_e900` | [original candidate](globals/g_0000_e900.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_ea00` | [original candidate](globals/g_0000_ea00.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_eb00` | [original candidate](globals/g_0000_eb00.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_d3e8` | [original candidate](globals/g_0000_d3e8.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_d4e8` | [original candidate](globals/g_0000_d4e8.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_d5e8` | [original candidate](globals/g_0000_d5e8.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_d6e8` | [original candidate](globals/g_0000_d6e8.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_7552` | [original candidate](globals/g_0000_7552.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_188c` | [original candidate](globals/g_0000_188c.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_188e` | [original candidate](globals/g_0000_188e.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_851f` | [original candidate](globals/g_0000_851f.md) | 1 | 1 | 3 | analysis candidate |
| `g_0000_7587` | [original candidate](globals/g_0000_7587.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_7562` | [original candidate](globals/g_0000_7562.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_75ac` | [original candidate](globals/g_0000_75ac.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_75ad` | [original candidate](globals/g_0000_75ad.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_1862` | [original candidate](globals/g_0000_1862.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_7888` | [background.tileScrollProgress](../src/game/world/background.ts) | 1 | 2 | 1 | component-field |
| `g_0000_7818` | [original candidate](globals/g_0000_7818.md) | 1 | 2 | 2 | analysis candidate |
| `g_0000_75bc` | [requiredAt(entities.items, index).x & 255](../src/game/entities/pool.ts) | 1 | 9 | 9 | component-field |
| `g_0000_75c1` | [requiredAt(entities.items, index).x >>> 8](../src/game/entities/pool.ts) | 1 | 9 | 9 | component-field |
| `g_0000_7705` | [requiredAt(background.columns, index).status](../src/game/world/background.ts) | 1 | 3 | 2 | component-field |
| `g_0000_771a` | [requiredAt(background.columns, index).delay](../src/game/world/background.ts) | 1 | 1 | 3 | component-field |
| `g_0000_770c` | [original candidate](globals/g_0000_770c.md) | 1 | 1 | 2 | analysis candidate |
| `g_0000_7728` | [requiredAt(background.overlays, index).status](../src/game/world/background.ts) | 1 | 2 | 3 | component-field |
| `g_0000_76fe` | [requiredAt(background.columns, index).height](../src/game/world/background.ts) | 1 | 2 | 1 | component-field |
| `g_0000_1a78` | [original candidate](globals/g_0000_1a78.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_7578` | [requiredAt(background.columns, index).sourceCursor & 255](../src/game/world/background.ts) | 1 | 1 | 2 | component-field |
| `g_0000_1a7a` | [original candidate](globals/g_0000_1a7a.md) | 1, 2 | 1 | 1 | analysis candidate |
| `g_0000_757f` | [requiredAt(background.columns, index).sourceCursor >>> 8](../src/game/world/background.ts) | 1 | 1 | 2 | component-field |
| `g_0000_1a7b` | [original candidate](globals/g_0000_1a7b.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_76e2` | [requiredAt(background.columns, index).destinationCell & 255](../src/game/world/background.ts) | 1 | 2 | 1 | component-field |
| `g_0000_1a7d` | [original candidate](globals/g_0000_1a7d.md) | 1, 2 | 1 | 1 | analysis candidate |
| `g_0000_76e9` | [requiredAt(background.columns, index).destinationCell >>> 8](../src/game/world/background.ts) | 1 | 2 | 1 | component-field |
| `g_0000_1a7e` | [original candidate](globals/g_0000_1a7e.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_7713` | [original candidate](globals/g_0000_7713.md) | 1 | 2 | 2 | analysis candidate |
| `g_0000_7560` | [original candidate](globals/g_0000_7560.md) | 1, 2 | 4 | 4 | analysis candidate |
| `g_0000_1ca7` | [background.backgroundProcessingMode](../src/game/world/background.ts) | 1 | 1 | 1 | component-field |
| `g_0000_7628` | [renderer.rendererCombinedPhase](../src/game/rendering/scene/renderer.ts) | 1 | 1 | 1 | component-field |
| `g_0000_188a` | [original candidate](globals/g_0000_188a.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_7750` | [requiredAt(background.overlays, index).heightIndex](../src/game/world/background.ts) | 1 | 1 | 1 | component-field |
| `g_0000_773c` | [requiredAt(background.overlays, index).tileCursor & 255](../src/game/world/background.ts) | 1 | 1 | 2 | component-field |
| `g_0000_7732` | [requiredAt(background.overlays, index).tileCursor >>> 8](../src/game/world/background.ts) | 1 | 1 | 2 | component-field |
| `g_0000_2032` | [original candidate](globals/g_0000_2032.md) | 1 | 2 | 0 | analysis candidate |
| `g_0000_7561` | [original candidate](globals/g_0000_7561.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_7746` | [requiredAt(background.overlays, index).fill](../src/game/world/background.ts) | 1 | 1 | 1 | component-field |
| `g_0000_1c3a` | [original candidate](globals/g_0000_1c3a.md) | 2 | 1 | 0 | analysis candidate |
| `g_0000_2001` | [original candidate](globals/g_0000_2001.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_756b` | [background.backgroundStream](../src/game/world/background.ts) | 1, 2 | 3 | 2 | component-field |
| `g_0000_756c` | [original candidate](globals/g_0000_756c.md) | 1 | 1 | 2 | analysis candidate |
| `g_0000_7719` | [original candidate](globals/g_0000_7719.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_7704` | [original candidate](globals/g_0000_7704.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_770b` | [original candidate](globals/g_0000_770b.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_7712` | [original candidate](globals/g_0000_7712.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_7727` | [original candidate](globals/g_0000_7727.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_206e` | [original candidate](globals/g_0000_206e.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_207a` | [original candidate](globals/g_0000_207a.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_1d20` | [original candidate](globals/g_0000_1d20.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_2079` | [original candidate](globals/g_0000_2079.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_756d` | [background.stageLayoutSelector](../src/game/world/background.ts) | 1 | 1 | 1 | component-field |
| `g_0000_2064` | [original candidate](globals/g_0000_2064.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_2065` | [original candidate](globals/g_0000_2065.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_7569` | [background.backgroundDescriptorTable](../src/game/world/background.ts) | 2 | 1 | 1 | component-field |
| `g_0000_1dc5` | [original candidate](globals/g_0000_1dc5.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_7547` | [original candidate](globals/g_0000_7547.md) | 1 | 2 | 2 | analysis candidate |
| `g_0000_7721` | [original candidate](globals/g_0000_7721.md) | 1 | 1 | 2 | analysis candidate |
| `g_0000_204b` | [original candidate](globals/g_0000_204b.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_76f0` | [original candidate](globals/g_0000_76f0.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_76f7` | [original candidate](globals/g_0000_76f7.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_7859` | [original candidate](globals/g_0000_7859.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_785a` | [original candidate](globals/g_0000_785a.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_785b` | [original candidate](globals/g_0000_785b.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_2460` | [original candidate](globals/g_0000_2460.md) | 1, 2 | 2 | 1 | analysis candidate |
| `g_0000_2322` | [original candidate](globals/g_0000_2322.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_2323` | [original candidate](globals/g_0000_2323.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_2324` | [original candidate](globals/g_0000_2324.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_2327` | [original candidate](globals/g_0000_2327.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_2461` | [original candidate](globals/g_0000_2461.md) | 1 | 2 | 1 | analysis candidate |
| `g_0000_7541` | [original candidate](globals/g_0000_7541.md) | 1 | 1 | 2 | analysis candidate |
| `g_0000_855f` | [original candidate](globals/g_0000_855f.md) | 1 | 14 | 13 | analysis candidate |
| `g_0000_8560` | [original candidate](globals/g_0000_8560.md) | 1 | 13 | 11 | analysis candidate |
| `g_0000_855d` | [renderer.clipLeft](../src/game/rendering/scene/renderer.ts) | 1 | 13 | 10 | component-field |
| `g_0000_855e` | [original candidate](globals/g_0000_855e.md) | 1 | 14 | 11 | analysis candidate |
| `g_0000_755f` | [input.cachedKey](../src/game/input/controls.ts) | 1 | 2 | 2 | buffered character, non-character key or timeout; original byte is verification-only |
| `g_0000_754d` | [original candidate](globals/g_0000_754d.md) | 1 | 3 | 3 | analysis candidate |
| `g_0000_785c` | [highScores.highScoreNameCursor](../src/game/session/high-scores.ts) | 1 | 2 | 1 | component-field |
| `g_0000_785e` | [highScores.highScoreEntryTimeout](../src/game/session/high-scores.ts) | 1 | 1 | 1 | component-field |
| `g_0000_785f` | [original candidate](globals/g_0000_785f.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_785d` | [highScores.highScoreNameByteOffset](../src/game/session/high-scores.ts) | 1 | 2 | 1 | component-field |
| `g_0000_261d` | [original candidate](globals/g_0000_261d.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_7559` | [requiredAt(hud.scoreDigits, index)](../src/game/session/hud.ts) | 1, 2 | 2 | 2 | component-field |
| `g_0000_75b7` | [requiredAt(entities.items, index).xFraction](../src/game/entities/pool.ts) | 1 | 1 | 2 | component-field |
| `g_0000_7787` | [original candidate](globals/g_0000_7787.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_7796` | [original candidate](globals/g_0000_7796.md) | 1 | 2 | 2 | analysis candidate |
| `g_0000_77a0` | [original candidate](globals/g_0000_77a0.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_3c39` | [original candidate](globals/g_0000_3c39.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_77aa` | [requiredAt(entities.items, index).linkedSlot](../src/game/entities/pool.ts) | 1 | 9 | 5 | component-field |
| `g_0000_7827` | [actor.control.defaultSelection](../src/game/actors/game-actor.ts) | 1 | 4 | 1 | typed actor-owned state; historical byte encoding retired |
| `g_0000_758f` | [original candidate](globals/g_0000_758f.md) | 1 | 5 | 3 | analysis candidate |
| `g_0000_77eb` | [original candidate](globals/g_0000_77eb.md) | 1 | 2 | 3 | analysis candidate |
| `g_0000_7607` | [requiredAt(entities.items, index).animationFrame](../src/game/entities/pool.ts) | 1 | 3 | 4 | component-field |
| `g_0000_77a5` | [original candidate](globals/g_0000_77a5.md) | 1 | 1 | 2 | analysis candidate |
| `g_0000_7611` | [requiredAt(entities.items, index).horizontalDelta](../src/game/entities/pool.ts) | 1 | 2 | 3 | component-field |
| `g_0000_7836` | [requiredAt(entities.items, index).boundaryState](../src/game/entities/pool.ts) | 1 | 1 | 2 | component-field |
| `g_0000_7831` | [entities.items[index].boundaryMode](../src/game/entities/pool.ts) | 1 | 1 | 6 | component-field |
| `g_0000_7822` | [requiredAt(entities.items, index).actionLockTicks](../src/game/entities/pool.ts) | 1 | 3 | 3 | component-field |
| `g_0000_778c` | [requiredAt(entities.items, index).framePhase](../src/game/entities/pool.ts) | 1 | 2 | 7 | component-field |
| `g_0000_7791` | [original candidate](globals/g_0000_7791.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_7764` | [requiredAt(entities.items, index).frameSelector](../src/game/entities/pool.ts) | 1 | 2 | 3 | component-field |
| `g_0000_7854` | [requiredAt(entities.items, index).targetSlot](../src/game/entities/pool.ts) | 1 | 2 | 2 | component-field |
| `g_0000_75e9` | [requiredAt(entities.items, index).facing](../src/game/entities/pool.ts) | 1 | 13 | 4 | component-field |
| `g_0000_7845` | [requiredAt(entities.items, index).geometryFacing](../src/game/entities/pool.ts) | 1 | 5 | 3 | component-field |
| `g_0000_7616` | [requiredAt(entities.items, index).direction](../src/game/entities/pool.ts) | 1 | 3 | 6 | component-field |
| `g_0000_36b0` | [original candidate](globals/g_0000_36b0.md) | 1 | 2 | 0 | analysis candidate |
| `g_0000_29cb` | [original candidate](globals/g_0000_29cb.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_75e4` | [requiredAt(entities.items, index).y](../src/game/entities/pool.ts) | 1 | 10 | 7 | component-field |
| `g_0000_75f8` | [requiredAt(entities.items, index).initialYOrYCopy](../src/game/entities/pool.ts) | 1 | 1 | 2 | component-field |
| `g_0000_3c4d` | [original candidate](globals/g_0000_3c4d.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_29cf` | [original candidate](globals/g_0000_29cf.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_765b` | [original candidate](globals/g_0000_765b.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_7663` | [original candidate](globals/g_0000_7663.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_8525` | [original candidate](globals/g_0000_8525.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_2a4c` | [original candidate](globals/g_0000_2a4c.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_2a56` | [original candidate](globals/g_0000_2a56.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_2a44` | [original candidate](globals/g_0000_2a44.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_2ab9` | [original candidate](globals/g_0000_2ab9.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_2a5e` | [original candidate](globals/g_0000_2a5e.md) | 1 | 2 | 2 | analysis candidate |
| `g_0000_2ac3` | [original candidate](globals/g_0000_2ac3.md) | 1 | 2 | 0 | analysis candidate |
| `g_0000_2a60` | [original candidate](globals/g_0000_2a60.md) | 1 | 2 | 2 | analysis candidate |
| `g_0000_2acd` | [original candidate](globals/g_0000_2acd.md) | 1 | 2 | 0 | analysis candidate |
| `g_0000_2a5f` | [original candidate](globals/g_0000_2a5f.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_2ab5` | [original candidate](globals/g_0000_2ab5.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_7689` | [original candidate](globals/g_0000_7689.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_2ad7` | [original candidate](globals/g_0000_2ad7.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_2ba3` | [original candidate](globals/g_0000_2ba3.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_77e6` | [requiredAt(entities.items, index).renderedFrame](../src/game/entities/pool.ts) | 1 | 3 | 2 | component-field |
| `g_0000_75ee` | [requiredAt(entities.items, index).geometryFrame](../src/game/entities/pool.ts) | 1 | 4 | 1 | component-field |
| `g_0000_2ae1` | [original candidate](globals/g_0000_2ae1.md) | 1 | 3 | 0 | analysis candidate |
| `g_0000_3ead` | [original candidate](globals/g_0000_3ead.md) | 1 | 4 | 0 | analysis candidate |
| `g_0000_2ba2` | [original candidate](globals/g_0000_2ba2.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_7633` | [original candidate](globals/g_0000_7633.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_2aeb` | [original candidate](globals/g_0000_2aeb.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_2b8e` | [original candidate](globals/g_0000_2b8e.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_764e` | [original candidate](globals/g_0000_764e.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_2b96` | [original candidate](globals/g_0000_2b96.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_2b9c` | [original candidate](globals/g_0000_2b9c.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_2b90` | [original candidate](globals/g_0000_2b90.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_763d` | [original candidate](globals/g_0000_763d.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_75f3` | [requiredAt(entities.items, index).projectedX](../src/game/entities/pool.ts) | 1 | 10 | 1 | component-field |
| `g_0000_3fa0` | [original candidate](globals/g_0000_3fa0.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_7769` | [requiredAt(entities.items, index).frameDuration](../src/game/entities/pool.ts) | 1 | 2 | 4 | component-field |
| `g_0000_75c6` | [original candidate](globals/g_0000_75c6.md) | 1 | 2 | 3 | analysis candidate |
| `g_0000_75cb` | [original candidate](globals/g_0000_75cb.md) | 1 | 2 | 3 | analysis candidate |
| `g_0000_75d5` | [original candidate](globals/g_0000_75d5.md) | 1 | 2 | 4 | analysis candidate |
| `g_0000_3691` | [original candidate](globals/g_0000_3691.md) | 1 | 2 | 2 | analysis candidate |
| `g_0000_762d` | [original candidate](globals/g_0000_762d.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_3289` | [original candidate](globals/g_0000_3289.md) | 1, 2 | 1 | 1 | analysis candidate |
| `g_0000_328c` | [original candidate](globals/g_0000_328c.md) | 1, 2 | 0 | 1 | analysis candidate |
| `g_0000_3075` | [original candidate](globals/g_0000_3075.md) | 1, 2 | 2 | 1 | analysis candidate |
| `g_0000_3076` | [original candidate](globals/g_0000_3076.md) | 1 | 2 | 1 | analysis candidate |
| `g_0000_328a` | [original candidate](globals/g_0000_328a.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_328d` | [original candidate](globals/g_0000_328d.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_328f` | [original candidate](globals/g_0000_328f.md) | 1, 2 | 1 | 1 | analysis candidate |
| `g_0000_3292` | [original candidate](globals/g_0000_3292.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_3290` | [original candidate](globals/g_0000_3290.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_3293` | [original candidate](globals/g_0000_3293.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_3326` | [original candidate](globals/g_0000_3326.md) | 1, 2 | 1 | 1 | analysis candidate |
| `g_0000_3329` | [original candidate](globals/g_0000_3329.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_332c` | [original candidate](globals/g_0000_332c.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_3327` | [original candidate](globals/g_0000_3327.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_332a` | [original candidate](globals/g_0000_332a.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_332d` | [original candidate](globals/g_0000_332d.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_3335` | [original candidate](globals/g_0000_3335.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_3332` | [original candidate](globals/g_0000_3332.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_332f` | [original candidate](globals/g_0000_332f.md) | 1, 2 | 1 | 1 | analysis candidate |
| `g_0000_3336` | [original candidate](globals/g_0000_3336.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_3333` | [original candidate](globals/g_0000_3333.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_3330` | [original candidate](globals/g_0000_3330.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_3113` | [original candidate](globals/g_0000_3113.md) |  | 0 | 0 | analysis candidate |
| `g_0000_33bb` | [original candidate](globals/g_0000_33bb.md) | 2 | 1 | 1 | analysis candidate |
| `g_0000_33be` | [original candidate](globals/g_0000_33be.md) | 2 | 1 | 1 | analysis candidate |
| `g_0000_7568` | [original candidate](globals/g_0000_7568.md) | 1 | 2 | 2 | analysis candidate |
| `g_0000_379d` | [original candidate](globals/g_0000_379d.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_37b1` | [original candidate](globals/g_0000_37b1.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_3c61` | [original candidate](globals/g_0000_3c61.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_3ac5` | [original candidate](globals/g_0000_3ac5.md) | 2 | 1 | 0 | analysis candidate |
| `g_0000_370f` | [original candidate](globals/g_0000_370f.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_3077` | [original candidate](globals/g_0000_3077.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_30b7` | [original candidate](globals/g_0000_30b7.md) | 2 | 1 | 0 | analysis candidate |
| `g_0000_761b` | [requiredAt(entities.items, index).actionMode](../src/game/entities/pool.ts) | 1 | 6 | 3 | component-field |
| `g_0000_777d` | [actor-owned control or retired execution storage: actionTable](../tools/verification/actors/action-reference.ts) | 1 | 3 | 1 | original-format-evidence |
| `g_0000_7782` | [actor-owned control or retired execution storage: actionTable](../tools/verification/actors/action-reference.ts) | 1 | 3 | 1 | original-format-evidence |
| `g_0000_759b` | [original candidate](globals/g_0000_759b.md) | 1 | 2 | 1 | analysis candidate |
| `g_0000_3f59` | [original candidate](globals/g_0000_3f59.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_3f58` | [original candidate](globals/g_0000_3f58.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_7596` | [original candidate](globals/g_0000_7596.md) | 1 | 2 | 2 | analysis candidate |
| `g_0000_3c76` | [original candidate](globals/g_0000_3c76.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_7595` | [original candidate](globals/g_0000_7595.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_3c75` | [original candidate](globals/g_0000_3c75.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_3d91` | [original candidate](globals/g_0000_3d91.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_3d92` | [original candidate](globals/g_0000_3d92.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_3f3b` | [original candidate](globals/g_0000_3f3b.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_759f` | [original candidate](globals/g_0000_759f.md) | 1 | 4 | 3 | analysis candidate |
| `g_0000_3fdf` | [actor.control.requestPolicy](../src/game/actors/game-actor.ts) | 1 | 1 | 1 | typed actor-owned state; historical byte encoding retired |
| `g_0000_75da` | [actor.control.pending](../src/game/actors/game-actor.ts) | 1 | 1 | 3 | typed actor-owned state; historical byte encoding retired |
| `g_0000_75df` | [actor.control.desiredSelection / immediate](../src/game/actors/game-actor.ts) | 1 | 3 | 4 | typed actor-owned state; historical byte encoding retired |
| `g_0000_7778` | [actor.control.lastSelection](../src/game/actors/game-actor.ts) | 1 | 8 | 4 | typed actor-owned state; historical byte encoding retired |
| `g_0000_7624` | [input.demoInputMask](../src/game/input/controls.ts) | 1 | 1 | 1 | component-field |
| `g_0000_7623` | [input.demoInputCountdown](../src/game/input/controls.ts) | 1 | 1 | 1 | component-field |
| `g_0000_4162` | [original candidate](globals/g_0000_4162.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_4152` | [original candidate](globals/g_0000_4152.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_417d` | [original candidate](globals/g_0000_417d.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_4273` | [original candidate](globals/g_0000_4273.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_4263` | [original candidate](globals/g_0000_4263.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_4231` | [original candidate](globals/g_0000_4231.md) | 2 | 1 | 0 | analysis candidate |
| `g_0000_775a` | [actor-owned control or retired execution storage: scriptCursor](../tools/verification/actors/action-reference.ts) | 1 | 1 | 2 | original-format-evidence |
| `g_0000_7773` | [actor-owned control or retired execution storage: scriptFlags](../tools/verification/actors/action-reference.ts) | 1 | 2 | 4 | original-format-evidence |
| `g_0000_781d` | [original candidate](globals/g_0000_781d.md) | 1 | 2 | 3 | analysis candidate |
| `g_0000_77b4` | [original candidate](globals/g_0000_77b4.md) | 1 | 1 | 3 | analysis candidate |
| `g_0000_77b9` | [original candidate](globals/g_0000_77b9.md) | 1 | 1 | 4 | analysis candidate |
| `g_0000_4f50` | [original candidate](globals/g_0000_4f50.md) | 1 | 2 | 0 | analysis candidate |
| `g_0000_4f51` | [original candidate](globals/g_0000_4f51.md) | 1 | 2 | 0 | analysis candidate |
| `g_0000_775f` | [actor-owned control or retired execution storage: scriptCursor](../tools/verification/actors/action-reference.ts) | 1 | 1 | 2 | original-format-evidence |
| `g_0000_7576` | [entities.currentEntitySlot](../src/game/entities/pool.ts) | 1 | 4 | 1 | component-field |
| `g_0000_7573` | [actor-owned control or retired execution storage: scriptBase](../tools/verification/actors/action-reference.ts) | 1, 2 | 7 | 5 | original-format-evidence |
| `g_0000_7574` | [original candidate](globals/g_0000_7574.md) | 1 | 4 | 5 | analysis candidate |
| `g_0000_77f0` | [actor-owned control or retired execution storage: interruptedScript](../tools/verification/actors/action-reference.ts) | 1 | 1 | 4 | original-format-evidence |
| `g_0000_77f5` | [original candidate](globals/g_0000_77f5.md) | 1 | 1 | 4 | analysis candidate |
| `g_0000_782c` | [original candidate](globals/g_0000_782c.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_7575` | [actor-owned control or retired execution storage: verticalDelta](../tools/verification/actors/action-reference.ts) | 1 | 1 | 1 | original-format-evidence |
| `g_0000_45b1` | [original candidate](globals/g_0000_45b1.md) | 2 | 1 | 0 | analysis candidate |
| `g_0000_464b` | [original candidate](globals/g_0000_464b.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_484d` | [original candidate](globals/g_0000_484d.md) | 1 | 2 | 2 | analysis candidate |
| `g_0000_4706` | [original candidate](globals/g_0000_4706.md) | 1 | 2 | 0 | analysis candidate |
| `g_0000_77af` | [requiredAt(entities.items, index).linkedState](../src/game/entities/pool.ts) | 1 | 3 | 2 | component-field |
| `g_0000_776e` | [actor-owned control or retired execution storage: scriptLoopCounter](../tools/verification/actors/action-reference.ts) | 1 | 1 | 2 | original-format-evidence |
| `g_0000_4427` | [original candidate](globals/g_0000_4427.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_484e` | [original candidate](globals/g_0000_484e.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_7840` | [original candidate](globals/g_0000_7840.md) | 1 | 1 | 2 | analysis candidate |
| `g_0000_7813` | [original candidate](globals/g_0000_7813.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_7804` | [original candidate](globals/g_0000_7804.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_784a` | [actor.control.linkedIdentity](../src/game/actors/game-actor.ts) | 1 | 1 | 1 | typed actor-owned state; historical byte encoding retired |
| `g_0000_46fc` | [original candidate](globals/g_0000_46fc.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_4c9d` | [suspended native generator; original cursor retired](../docs/typescript-architecture.md) | 1 | 2 | 2 | execution-plumbing-eliminated |
| `g_0000_4ad5` | [original candidate](globals/g_0000_4ad5.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_4b04` | [original candidate](globals/g_0000_4b04.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_4b03` | [original candidate](globals/g_0000_4b03.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_4b02` | [original candidate](globals/g_0000_4b02.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_4b01` | [original candidate](globals/g_0000_4b01.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_4c9b` | [native actor-owned reaction predicate and behavior factory](../docs/typescript-architecture.md) | 1, 2 | 1 | 3 | execution-plumbing-eliminated |
| `g_0000_4c9c` | [original candidate](globals/g_0000_4c9c.md) | 1 | 0 | 3 | analysis candidate |
| `g_0000_4cb5` | [original candidate](globals/g_0000_4cb5.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_77be` | [original candidate](globals/g_0000_77be.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_77c8` | [original candidate](globals/g_0000_77c8.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_77d2` | [original candidate](globals/g_0000_77d2.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_77dc` | [original candidate](globals/g_0000_77dc.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_77c3` | [original candidate](globals/g_0000_77c3.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_77cd` | [original candidate](globals/g_0000_77cd.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_77d7` | [original candidate](globals/g_0000_77d7.md) | 1 | 1 | 2 | analysis candidate |
| `g_0000_77e1` | [original candidate](globals/g_0000_77e1.md) | 1 | 1 | 2 | analysis candidate |
| `g_0000_77fa` | [actor-owned control or retired execution storage: returnScript](../tools/verification/actors/action-reference.ts) | 1 | 1 | 1 | original-format-evidence |
| `g_0000_77ff` | [original candidate](globals/g_0000_77ff.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_4f34` | [original candidate](globals/g_0000_4f34.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_7632` | [audio.initializedSoundSequence](../src/game/audio/tracks.ts) | 1 | 1 | 2 | component-field |
| `g_0000_54c9` | [original candidate](globals/g_0000_54c9.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_54b2` | [original candidate](globals/g_0000_54b2.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_5742` | [original candidate](globals/g_0000_5742.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_5879` | [original candidate](globals/g_0000_5879.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_5944` | [original candidate](globals/g_0000_5944.md) | 1 | 1 | 2 | analysis candidate |
| `g_0000_5a73` | [original candidate](globals/g_0000_5a73.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_5a8d` | [original candidate](globals/g_0000_5a8d.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_5cdd` | [original candidate](globals/g_0000_5cdd.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_5cb3` | [original candidate](globals/g_0000_5cb3.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_6119` | [original candidate](globals/g_0000_6119.md) | 1 | 2 | 0 | analysis candidate |
| `g_0000_5fda` | [original candidate](globals/g_0000_5fda.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_5fd7` | [original candidate](globals/g_0000_5fd7.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_5fd8` | [original candidate](globals/g_0000_5fd8.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_5fd9` | [original candidate](globals/g_0000_5fd9.md) | 1 | 1 | 3 | analysis candidate |
| `g_0000_63f2` | [audio.soundTrackHigh](../src/game/audio/tracks.ts) | 1 | 2 | 1 | component-field |
| `g_0000_63f3` | [audio.soundTrackLow](../src/game/audio/tracks.ts) | 1 | 2 | 1 | component-field |
| `g_0000_63e9` | [original candidate](globals/g_0000_63e9.md) | 1 | 2 | 1 | analysis candidate |
| `g_0000_8545` | [original candidate](globals/g_0000_8545.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_63ee` | [original candidate](globals/g_0000_63ee.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_6b4f` | [original candidate](globals/g_0000_6b4f.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_6b4d` | [original candidate](globals/g_0000_6b4d.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_6b50` | [original candidate](globals/g_0000_6b50.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_6b4e` | [original candidate](globals/g_0000_6b4e.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_6b51` | [original candidate](globals/g_0000_6b51.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_679f` | [original candidate](globals/g_0000_679f.md) | 1, 2 | 1 | 1 | analysis candidate |
| `g_0000_6b52` | [original candidate](globals/g_0000_6b52.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_67a0` | [original candidate](globals/g_0000_67a0.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_6b53` | [original candidate](globals/g_0000_6b53.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_6782` | [original candidate](globals/g_0000_6782.md) | 1, 2 | 1 | 1 | analysis candidate |
| `g_0000_6b54` | [original candidate](globals/g_0000_6b54.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_6783` | [original candidate](globals/g_0000_6783.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_63ef` | [original candidate](globals/g_0000_63ef.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_63e8` | [original candidate](globals/g_0000_63e8.md) | 1 | 2 | 1 | analysis candidate |
| `g_0000_8544` | [original candidate](globals/g_0000_8544.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_63f0` | [original candidate](globals/g_0000_63f0.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_8542` | [original candidate](globals/g_0000_8542.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_63ea` | [original candidate](globals/g_0000_63ea.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_8543` | [original candidate](globals/g_0000_8543.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_63f1` | [audio.activeSoundTrackCounter](../src/game/audio/tracks.ts) | 1 | 1 | 2 | component-field |
| `g_0000_63f4` | [original candidate](globals/g_0000_63f4.md) | 1 | 1 | 2 | analysis candidate |
| `g_0000_63f5` | [original candidate](globals/g_0000_63f5.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_63f6` | [original candidate](globals/g_0000_63f6.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_6448` | [original candidate](globals/g_0000_6448.md) | 1 | 2 | 0 | analysis candidate |
| `g_0000_6442` | [original candidate](globals/g_0000_6442.md) | 1 | 1 | 2 | analysis candidate |
| `g_0000_6443` | [original candidate](globals/g_0000_6443.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_6444` | [original candidate](globals/g_0000_6444.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_635a` | [original candidate](globals/g_0000_635a.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_635b` | [original candidate](globals/g_0000_635b.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_632a` | [original candidate](globals/g_0000_632a.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_632b` | [original candidate](globals/g_0000_632b.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_629a` | [original candidate](globals/g_0000_629a.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_63fa` | [original candidate](globals/g_0000_63fa.md) | 1, 2 | 1 | 1 | analysis candidate |
| `g_0000_629b` | [original candidate](globals/g_0000_629b.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_63fb` | [original candidate](globals/g_0000_63fb.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_62ca` | [original candidate](globals/g_0000_62ca.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_63fc` | [original candidate](globals/g_0000_63fc.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_62cb` | [original candidate](globals/g_0000_62cb.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_63fd` | [original candidate](globals/g_0000_63fd.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_62fa` | [original candidate](globals/g_0000_62fa.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_63fe` | [original candidate](globals/g_0000_63fe.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_62fb` | [original candidate](globals/g_0000_62fb.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_63ff` | [original candidate](globals/g_0000_63ff.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_6294` | [original candidate](globals/g_0000_6294.md) | 2 | 2 | 1 | analysis candidate |
| `g_0000_6406` | [original candidate](globals/g_0000_6406.md) | 1, 2 | 1 | 1 | analysis candidate |
| `g_0000_6296` | [original candidate](globals/g_0000_6296.md) | 1, 2 | 1 | 1 | analysis candidate |
| `g_0000_6412` | [original candidate](globals/g_0000_6412.md) | 1 | 2 | 3 | analysis candidate |
| `g_0000_64b9` | [original candidate](globals/g_0000_64b9.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_6298` | [original candidate](globals/g_0000_6298.md) | 1, 2 | 2 | 2 | analysis candidate |
| `g_0000_64ba` | [original candidate](globals/g_0000_64ba.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_6299` | [original candidate](globals/g_0000_6299.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_63be` | [original candidate](globals/g_0000_63be.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_63d0` | [original candidate](globals/g_0000_63d0.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_6474` | [requiredAt(audio.tracks, index).targetPitch & 255](../src/game/audio/tracks.ts) | 1 | 3 | 1 | component-field |
| `g_0000_6468` | [requiredAt(audio.tracks, index).pitch & 255](../src/game/audio/tracks.ts) | 1 | 3 | 4 | component-field |
| `g_0000_647a` | [requiredAt(audio.tracks, index).targetPitch >>> 8](../src/game/audio/tracks.ts) | 1 | 3 | 1 | component-field |
| `g_0000_646e` | [requiredAt(audio.tracks, index).pitch >>> 8](../src/game/audio/tracks.ts) | 1 | 3 | 4 | component-field |
| `g_0000_852d` | [audio.outputEffectControl / audio.outputNoiseControl / audio.synthVoices](../src/game/audio/tracks.ts) | 1 | 1 | 2 | component-field |
| `g_0000_852e` | [original candidate](globals/g_0000_852e.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_645c` | [original candidate](globals/g_0000_645c.md) | 1 | 1 | 2 | analysis candidate |
| `g_0000_852f` | [original candidate](globals/g_0000_852f.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_6462` | [original candidate](globals/g_0000_6462.md) | 1 | 1 | 2 | analysis candidate |
| `g_0000_8530` | [original candidate](globals/g_0000_8530.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_63b2` | [original candidate](globals/g_0000_63b2.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_8532` | [original candidate](globals/g_0000_8532.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_63b8` | [original candidate](globals/g_0000_63b8.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_8533` | [original candidate](globals/g_0000_8533.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_638e` | [original candidate](globals/g_0000_638e.md) | 1 | 1 | 3 | analysis candidate |
| `g_0000_8531` | [original candidate](globals/g_0000_8531.md) | 1 | 1 | 2 | analysis candidate |
| `g_0000_6418` | [original candidate](globals/g_0000_6418.md) | 1 | 1 | 2 | analysis candidate |
| `g_0000_6407` | [original candidate](globals/g_0000_6407.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_6297` | [original candidate](globals/g_0000_6297.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_641e` | [original candidate](globals/g_0000_641e.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_6424` | [original candidate](globals/g_0000_6424.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_642a` | [original candidate](globals/g_0000_642a.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_6430` | [original candidate](globals/g_0000_6430.md) | 1 | 1 | 2 | analysis candidate |
| `g_0000_643c` | [original candidate](globals/g_0000_643c.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_649c` | [original candidate](globals/g_0000_649c.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_63ca` | [original candidate](globals/g_0000_63ca.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_6436` | [original candidate](globals/g_0000_6436.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_64a9` | [original candidate](globals/g_0000_64a9.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_6c32` | [original candidate](globals/g_0000_6c32.md) | 1 | 1 | 2 | analysis candidate |
| `g_0000_6486` | [original candidate](globals/g_0000_6486.md) | 1 | 1 | 2 | analysis candidate |
| `g_0000_6451` | [original candidate](globals/g_0000_6451.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_63ac` | [original candidate](globals/g_0000_63ac.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_6456` | [original candidate](globals/g_0000_6456.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_63a6` | [original candidate](globals/g_0000_63a6.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_6394` | [original candidate](globals/g_0000_6394.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_639a` | [original candidate](globals/g_0000_639a.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_63c4` | [original candidate](globals/g_0000_63c4.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_6480` | [original candidate](globals/g_0000_6480.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_63a0` | [original candidate](globals/g_0000_63a0.md) | 1 | 1 | 2 | analysis candidate |
| `g_0000_63eb` | [original candidate](globals/g_0000_63eb.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_74bf` | [original candidate](globals/g_0000_74bf.md) | 2 | 1 | 0 | analysis candidate |
| `g_0000_6a79` | [original candidate](globals/g_0000_6a79.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_648c` | [original candidate](globals/g_0000_648c.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_6a78` | [original candidate](globals/g_0000_6a78.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_6494` | [original candidate](globals/g_0000_6494.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_63d9` | [original candidate](globals/g_0000_63d9.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_6449` | [original candidate](globals/g_0000_6449.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_644a` | [original candidate](globals/g_0000_644a.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_6c38` | [original candidate](globals/g_0000_6c38.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_6c44` | [original candidate](globals/g_0000_6c44.md) | 1 | 1 | 2 | analysis candidate |
| `g_0000_6c3e` | [original candidate](globals/g_0000_6c3e.md) | 1 | 1 | 2 | analysis candidate |
| `g_0000_63e2` | [original candidate](globals/g_0000_63e2.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_6c4a` | [original candidate](globals/g_0000_6c4a.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_6c2c` | [original candidate](globals/g_0000_6c2c.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_63dc` | [original candidate](globals/g_0000_63dc.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_63d6` | [original candidate](globals/g_0000_63d6.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_7f69` | [original candidate](globals/g_0000_7f69.md) | 1 | 2 | 1 | analysis candidate |
| `g_0000_7f6a` | [original candidate](globals/g_0000_7f6a.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_7f67` | [original candidate](globals/g_0000_7f67.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_7f68` | [original candidate](globals/g_0000_7f68.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_7f8e` | [original candidate](globals/g_0000_7f8e.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_7f70` | [original candidate](globals/g_0000_7f70.md) | 1 | 2 | 1 | analysis candidate |
| `g_0000_7f75` | [original candidate](globals/g_0000_7f75.md) | 1 | 2 | 1 | analysis candidate |
| `g_0000_7f94` | [original candidate](globals/g_0000_7f94.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_7606` | [original candidate](globals/g_0000_7606.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_7f98` | [original candidate](globals/g_0000_7f98.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_7f9d` | [original candidate](globals/g_0000_7f9d.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_77ea` | [original candidate](globals/g_0000_77ea.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_7fa7` | [original candidate](globals/g_0000_7fa7.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_75b6` | [original candidate](globals/g_0000_75b6.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_7f93` | [original candidate](globals/g_0000_7f93.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_7f8f` | [original candidate](globals/g_0000_7f8f.md) | 1 | 2 | 1 | analysis candidate |
| `g_0000_7f99` | [original candidate](globals/g_0000_7f99.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_7f9e` | [original candidate](globals/g_0000_7f9e.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_7fa3` | [original candidate](globals/g_0000_7fa3.md) | 1 | 2 | 1 | analysis candidate |
| `g_0000_7f6b` | [original candidate](globals/g_0000_7f6b.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_7fa8` | [original candidate](globals/g_0000_7fa8.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_7fad` | [original candidate](globals/g_0000_7fad.md) | 1 | 2 | 1 | analysis candidate |
| `g_0000_7fb2` | [original candidate](globals/g_0000_7fb2.md) | 1 | 2 | 1 | analysis candidate |
| `g_0000_7f7a` | [original candidate](globals/g_0000_7f7a.md) | 1 | 2 | 1 | analysis candidate |
| `g_0000_7fb7` | [original candidate](globals/g_0000_7fb7.md) | 1 | 2 | 1 | analysis candidate |
| `g_0000_7f7f` | [original candidate](globals/g_0000_7f7f.md) | 1 | 2 | 1 | analysis candidate |
| `g_0000_7fbc` | [original candidate](globals/g_0000_7fbc.md) | 1 | 2 | 1 | analysis candidate |
| `g_0000_7890` | [original candidate](globals/g_0000_7890.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_791e` | [original candidate](globals/g_0000_791e.md) | 1 | 2 | 0 | analysis candidate |
| `g_0000_7f84` | [original candidate](globals/g_0000_7f84.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_79ac` | [original candidate](globals/g_0000_79ac.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_7a3a` | [original candidate](globals/g_0000_7a3a.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_7fc7` | [original candidate](globals/g_0000_7fc7.md) | 1 | 2 | 1 | analysis candidate |
| `g_0000_7fc6` | [original candidate](globals/g_0000_7fc6.md) | 1 | 2 | 1 | analysis candidate |
| `g_0000_7fab` | [original candidate](globals/g_0000_7fab.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_7faa` | [original candidate](globals/g_0000_7faa.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_7fa9` | [original candidate](globals/g_0000_7fa9.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_7fac` | [original candidate](globals/g_0000_7fac.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_873b` | [original candidate](globals/g_0000_873b.md) | 2 | 5 | 4 | analysis candidate |
| `g_0000_873a` | [original candidate](globals/g_0000_873a.md) | 1 | 4 | 2 | analysis candidate |
| `g_0000_7f65` | [timing.gameFrameCounter](../src/game/clock.ts) | 2 | 1 | 1 | component-field |
| `g_0000_7f61` | [timing.lastClockTick](../src/game/clock.ts) | 2 | 1 | 1 | component-field |
| `g_0000_7f63` | [timing.elapsedTickAccumulator](../src/game/clock.ts) | 2 | 1 | 1 | component-field |
| `g_0000_8080` | [original candidate](globals/g_0000_8080.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_7fc2` | [original candidate](globals/g_0000_7fc2.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_7fc1` | [original candidate](globals/g_0000_7fc1.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_8561` | [original candidate](globals/g_0000_8561.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_856e` | [original candidate](globals/g_0000_856e.md) | 2 | 8 | 3 | analysis candidate |
| `g_0000_8570` | [renderer.videoMode](../src/game/rendering/scene/renderer.ts) | 1 | 4 | 3 | component-field |
| `g_0000_873d` | [original candidate](globals/g_0000_873d.md) | 2 | 10 | 4 | analysis candidate |
| `g_0000_7fc3` | [original candidate](globals/g_0000_7fc3.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_7fc4` | [original candidate](globals/g_0000_7fc4.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_8557` | [original candidate](globals/g_0000_8557.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_7ad1` | [original candidate](globals/g_0000_7ad1.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_7ad2` | [original candidate](globals/g_0000_7ad2.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_7ae3` | [original candidate](globals/g_0000_7ae3.md) | 1, 2 | 2 | 2 | analysis candidate |
| `g_0000_7ae5` | [original candidate](globals/g_0000_7ae5.md) | 2 | 1 | 1 | analysis candidate |
| `g_0000_8d6c` | [audio.soundEnabled](../src/game/audio/tracks.ts) | 1 | 4 | 1 | component-field |
| `g_0000_854b` | [original candidate](globals/g_0000_854b.md) | 1 | 0 | 2 | analysis candidate |
| `g_0000_8412` | [original candidate](globals/g_0000_8412.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_841a` | [original candidate](globals/g_0000_841a.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_8419` | [original candidate](globals/g_0000_8419.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_840b` | [original candidate](globals/g_0000_840b.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_e710` | [original candidate](globals/g_0000_e710.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_ebe7` | [original candidate](globals/g_0000_ebe7.md) |  | 0 | 0 | analysis candidate |
| `g_0000_88cf` | [both browser profiles select PC-speaker title music directly](../docs/typescript-architecture.md) | 1 | 3 | 1 | execution-plumbing-eliminated |
| `g_0000_8586` | [original candidate](globals/g_0000_8586.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_8588` | [original candidate](globals/g_0000_8588.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_8584` | [original candidate](globals/g_0000_8584.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_8585` | [original candidate](globals/g_0000_8585.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_856c` | [original candidate](globals/g_0000_856c.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_856b` | [original candidate](globals/g_0000_856b.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_8569` | [original candidate](globals/g_0000_8569.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_856a` | [original candidate](globals/g_0000_856a.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_909d` | [original candidate](globals/g_0000_909d.md) | 2 | 2 | 1 | analysis candidate |
| `g_0000_857f` | [original candidate](globals/g_0000_857f.md) | 1 | 3 | 4 | analysis candidate |
| `g_0000_856d` | [original candidate](globals/g_0000_856d.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_8582` | [original candidate](globals/g_0000_8582.md) | 2 | 1 | 1 | analysis candidate |
| `g_0000_8575` | [original candidate](globals/g_0000_8575.md) | 2 | 4 | 4 | analysis candidate |
| `g_0000_8577` | [original candidate](globals/g_0000_8577.md) | 2 | 3 | 4 | analysis candidate |
| `g_0000_8571` | [original candidate](globals/g_0000_8571.md) | 2 | 4 | 4 | analysis candidate |
| `g_0000_857d` | [original candidate](globals/g_0000_857d.md) | 1 | 4 | 1 | analysis candidate |
| `g_0000_857e` | [original candidate](globals/g_0000_857e.md) | 1 | 4 | 1 | analysis candidate |
| `g_0000_85c1` | [original candidate](globals/g_0000_85c1.md) | 2 | 3 | 1 | analysis candidate |
| `g_0000_85c3` | [original candidate](globals/g_0000_85c3.md) | 2 | 3 | 1 | analysis candidate |
| `g_0000_8705` | [original candidate](globals/g_0000_8705.md) | 1 | 3 | 4 | analysis candidate |
| `g_0000_909b` | [original candidate](globals/g_0000_909b.md) | 2 | 1 | 1 | analysis candidate |
| `g_0000_8c0b` | [unused DOS/gameport storage removed from the browser API](../docs/typescript-architecture.md) | 1 | 1 | 1 | execution-plumbing-eliminated |
| `g_0000_8c0c` | [unused DOS/gameport storage removed from the browser API](../docs/typescript-architecture.md) | 2 | 1 | 1 | execution-plumbing-eliminated |
| `g_0000_8c0e` | [unused DOS/gameport storage removed from the browser API](../docs/typescript-architecture.md) | 2 | 1 | 1 | execution-plumbing-eliminated |
| `g_0000_8c10` | [unused DOS/gameport storage removed from the browser API](../docs/typescript-architecture.md) | 2 | 1 | 1 | execution-plumbing-eliminated |
| `g_0000_8c12` | [unused DOS/gameport storage removed from the browser API](../docs/typescript-architecture.md) | 2 | 1 | 1 | execution-plumbing-eliminated |
| `g_0000_88d0` | [original candidate](globals/g_0000_88d0.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_8d6d` | [audio.musicEnabled](../src/game/audio/tracks.ts) | 1 | 2 | 1 | component-field |
| `g_0000_8d68` | [original candidate](globals/g_0000_8d68.md) | 2, 4 | 2 | 1 | analysis candidate |
| `g_0000_8d7e` | [original candidate](globals/g_0000_8d7e.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_8d75` | [original candidate](globals/g_0000_8d75.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_8d78` | [original candidate](globals/g_0000_8d78.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_8d7b` | [requiredAt(audio.voices, index).countdown](../src/game/audio/tracks.ts) | 1 | 1 | 1 | component-field |
| `g_0000_8d6f` | [original candidate](globals/g_0000_8d6f.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_8d72` | [original candidate](globals/g_0000_8d72.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_8d81` | [original candidate](globals/g_0000_8d81.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_8d6e` | [audio.speakerVoiceCursor](../src/game/audio/tracks.ts) | 1 | 1 | 1 | component-field |
| `g_0000_8548` | [original candidate](globals/g_0000_8548.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_88d5` | [keyboard.lastChange](../src/game/input/keyboard.ts) | 1 | 1 | 1 | physical key press or release; original byte is verification-only |
| `g_0000_88d1` | [original candidate](globals/g_0000_88d1.md) | 2, 4 | 2 | 1 | analysis candidate |
| `g_0000_88d3` | [original candidate](globals/g_0000_88d3.md) | 2 | 0 | 1 | analysis candidate |
| `g_0000_8d6a` | [original candidate](globals/g_0000_8d6a.md) | 2 | 0 | 1 | analysis candidate |
| `g_0000_8fbc` | [original candidate](globals/g_0000_8fbc.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_8fbd` | [original candidate](globals/g_0000_8fbd.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_006c` | [original candidate](globals/g_0000_006c.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_88cd` | [pollingRngState](../tools/verification/data-codecs/original-components.ts) | 2 | 1 | 1 | original-format-evidence |
| `g_0000_88d6` | [historical resource storage: resources.assetDestinationOffset](../tests/native-fixture.mjs) | 1, 2 | 1 | 1 | original-format-evidence |
| `g_0000_88d7` | [original candidate](globals/g_0000_88d7.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_88d9` | [unused DOS/gameport storage removed from the browser API](../docs/typescript-architecture.md) | 2 | 1 | 1 | execution-plumbing-eliminated |
| `g_0000_909f` | [original candidate](globals/g_0000_909f.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_9213` | [original candidate](globals/g_0000_9213.md) | 2 | 1 | 1 | analysis candidate |
| `g_0000_921b` | [drawCgaSpans](../docs/typescript-architecture.md) | 2 | 1 | 1 | execution-plumbing-eliminated |
| `g_0000_9210` | [original candidate](globals/g_0000_9210.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_9222` | [original candidate](globals/g_0000_9222.md) | 1, 2 | 4 | 1 | analysis candidate |
| `g_0000_9211` | [original candidate](globals/g_0000_9211.md) | 2 | 1 | 1 | analysis candidate |
| `g_0000_9208` | [original candidate](globals/g_0000_9208.md) | 2 | 1 | 1 | analysis candidate |
| `g_0000_920a` | [original candidate](globals/g_0000_920a.md) | 2 | 1 | 1 | analysis candidate |
| `g_0000_920e` | [original candidate](globals/g_0000_920e.md) | 2 | 1 | 1 | analysis candidate |
| `g_0000_920c` | [original candidate](globals/g_0000_920c.md) | 2 | 1 | 1 | analysis candidate |
| `g_0000_9200` | [original candidate](globals/g_0000_9200.md) | 2 | 1 | 1 | analysis candidate |
| `g_0000_9206` | [original candidate](globals/g_0000_9206.md) | 2 | 1 | 1 | analysis candidate |
| `g_0000_9204` | [original candidate](globals/g_0000_9204.md) | 2 | 1 | 1 | analysis candidate |
| `g_0000_0002` | [original candidate](globals/g_0000_0002.md) | 1, 2 | 1 | 3 | analysis candidate |
| `g_0000_9202` | [original candidate](globals/g_0000_9202.md) | 2 | 0 | 1 | analysis candidate |
| `g_0000_9215` | [original candidate](globals/g_0000_9215.md) | 1, 2 | 4 | 1 | analysis candidate |
| `g_0000_9217` | [original candidate](globals/g_0000_9217.md) | 2 | 3 | 3 | analysis candidate |
| `g_0000_9219` | [original candidate](globals/g_0000_9219.md) | 2 | 3 | 3 | analysis candidate |
| `g_0000_9224` | [original candidate](globals/g_0000_9224.md) | 2 | 3 | 3 | analysis candidate |
| `g_0000_921d` | [original candidate](globals/g_0000_921d.md) | 2 | 3 | 3 | analysis candidate |
| `g_0000_921f` | [original candidate](globals/g_0000_921f.md) | 1 | 2 | 2 | analysis candidate |
| `g_0000_9220` | [original candidate](globals/g_0000_9220.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_9221` | [original candidate](globals/g_0000_9221.md) | 1 | 1 | 1 | analysis candidate |
| `g_0000_9781` | [original candidate](globals/g_0000_9781.md) | 1 | 1 | 0 | analysis candidate |
| `g_0000_00a0` | [original candidate](globals/g_0000_00a0.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_858a` | [original candidate](globals/g_0000_858a.md) | 1 | 2 | 2 | analysis candidate |
| `g_0000_858e` | [original candidate](globals/g_0000_858e.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_858c` | [original candidate](globals/g_0000_858c.md) | 1 | 2 | 2 | analysis candidate |
| `g_0000_8590` | [original candidate](globals/g_0000_8590.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_9732` | [original candidate](globals/g_0000_9732.md) | 2 | 2 | 2 | analysis candidate |
| `g_0000_8579` | [original candidate](globals/g_0000_8579.md) | 2 | 5 | 5 | analysis candidate |
| `g_0000_857b` | [original candidate](globals/g_0000_857b.md) | 2 | 2 | 4 | analysis candidate |
| `g_0000_9730` | [original candidate](globals/g_0000_9730.md) | 2 | 0 | 1 | analysis candidate |
| `g_0000_0003` | [original candidate](globals/g_0000_0003.md) | 1 | 2 | 3 | analysis candidate |
| `g_0000_0028` | [original candidate](globals/g_0000_0028.md) | 1 | 3 | 0 | analysis candidate |
| `g_0000_0001` | [original candidate](globals/g_0000_0001.md) | 1 | 0 | 3 | analysis candidate |
| `g_0000_00a1` | [original candidate](globals/g_0000_00a1.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_00a2` | [original candidate](globals/g_0000_00a2.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_00a3` | [original candidate](globals/g_0000_00a3.md) | 1 | 0 | 1 | analysis candidate |
| `g_0000_a160` | [original candidate](globals/g_0000_a160.md) | 2 | 2 | 2 | analysis candidate |
| `g_0000_a512` | [original candidate](globals/g_0000_a512.md) | 2 | 1 | 1 | analysis candidate |
| `g_0000_a510` | [original candidate](globals/g_0000_a510.md) | 2 | 2 | 2 | analysis candidate |
| `g_0000_a514` | [original candidate](globals/g_0000_a514.md) | 2 | 0 | 1 | analysis candidate |
| `g_ds_secondary_0002` | [original candidate](globals/g_ds_secondary_0002.md) | 1, 2 | 5 | 0 | analysis candidate |
| `g_ds_secondary_0522` | [original candidate](globals/g_ds_secondary_0522.md) | 2 | 3 | 1 | analysis candidate |
| `g_ds_secondary_0322` | [original candidate](globals/g_ds_secondary_0322.md) | 2 | 3 | 1 | analysis candidate |
| `g_ds_secondary_0001` | [original candidate](globals/g_ds_secondary_0001.md) | 1 | 1 | 0 | analysis candidate |
| `g_ds_secondary_0651` | [original candidate](globals/g_ds_secondary_0651.md) | 1 | 1 | 0 | analysis candidate |
