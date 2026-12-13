# Explicit interrupts and port I/O

These are static instruction sites. Register-selected port numbers and service parameters need dataflow tracing. Video-memory, BIOS ROM, and other memory-mapped accesses are additionally represented in each function's memory map.

| Site | Function | Instruction |
| --- | --- | --- |
| `0000:7f1d` | [GameTiming.paceGameFrame](../src/game/clock.ts) | `int 0x1a` |
| `0000:8171` | [SceneRenderer.scrollVideoWorkBufferRowAddresses](../src/game/rendering/scene/renderer.ts) | `out dx, ax` |
| `0000:81c2` | [SceneRenderer.scrollVideoWorkBufferRowAddresses](../src/game/rendering/scene/renderer.ts) | `out dx, ax` |
| `0000:8360` | [BadstrGame.run](../src/game/controller.ts) | `int 0x21` |
| `0000:8364` | [BadstrGame.run](../src/game/controller.ts) | `int 0x21` |
| `0000:8394` | [BadstrGame.run](../src/game/controller.ts) | `int 0x10` |
| `0000:8c66` | [measureGameportAxes](../docs/platform-profiles.md) | `in al, dx` |
| `0000:8c71` | [measureGameportAxes](../docs/platform-profiles.md) | `out dx, al` |
| `0000:8c77` | [measureGameportAxes](../docs/platform-profiles.md) | `in al, dx` |
| `0000:8ca2` | [calibrateGameport](../docs/platform-profiles.md) | `out dx, al` |
| `0000:8ca3` | [calibrateGameport](../docs/platform-profiles.md) | `in al, dx` |
| `0000:8d10` | [BadstrGame.run](../src/game/controller.ts) | `int 0x21` |
| `0000:8d42` | [SpeakerMixer.playNoiseBurst](../src/game/audio/speaker.ts) | `in al, 0x61` |
| `0000:8d48` | [SpeakerMixer.playNoiseBurst](../src/game/audio/speaker.ts) | `out 0x61, al` |
| `0000:8d58` | [SpeakerMixer.playNoiseBurst](../src/game/audio/speaker.ts) | `in al, 0x61` |
| `0000:8d5e` | [SpeakerMixer.playNoiseBurst](../src/game/audio/speaker.ts) | `out 0x61, al` |
| `0000:8e9f` | [BrowserGame.playTone](../src/game.ts) | `out 0x43, al` |
| `0000:8ea2` | [BrowserGame.playTone](../src/game.ts) | `out 0x42, al` |
| `0000:8ea6` | [BrowserGame.playTone](../src/game.ts) | `out 0x42, al` |
| `0000:8ea8` | [BrowserGame.playTone](../src/game.ts) | `in al, 0x61` |
| `0000:8eac` | [BrowserGame.playTone](../src/game.ts) | `out 0x61, al` |
| `0000:8eaf` | [BrowserGame.silence](../src/game.ts) | `in al, 0x61` |
| `0000:8eb3` | [BrowserGame.silence](../src/game.ts) | `out 0x61, al` |
| `0000:8ec0` | [GameKeyboard.pollKeysAndHotkeys](../src/game/input/keyboard.ts) | `int 0x16` |
| `0000:8ec6` | [GameKeyboard.pollKeysAndHotkeys](../src/game/input/keyboard.ts) | `int 0x16` |
| `0000:8efc` | [GameKeyboard.pollKeysAndHotkeys](../src/game/input/keyboard.ts) | `int 0x16` |
| `0000:8f21` | [GameKeyboard.pollKeysAndHotkeys](../src/game/input/keyboard.ts) | `int 0x10` |
| `0000:8f2f` | [GameKeyboard.pollKeysAndHotkeys](../src/game/input/keyboard.ts) | `int 0x21` |
| `0000:8f36` | [BrowserGame](../src/game.ts) | `int 0x21` |
| `0000:8f47` | [BrowserGame](../src/game.ts) | `int 0x21` |
| `0000:8f4d` | [BrowserGame](../src/game.ts) | `int 0x21` |
| `0000:8f5e` | [BrowserGame](../src/game.ts) | `int 0x21` |
| `0000:8f6b` | [GameKeyboard.keyboardInterruptHandler](../src/game/input/keyboard.ts) | `in al, 0x60` |
| `0000:8fd9` | [Actor.stop](../src/game/actors/actor.ts) | `int 0x21` |
| `0000:8fe5` | [Actor.stop](../src/game/actors/actor.ts) | `int 0x21` |
| `0000:9061` | [readResourceWithDos](../docs/platform-profiles.md) | `int 0x21` |
| `0000:9078` | [readResourceWithDos](../docs/platform-profiles.md) | `int 0x21` |
| `0000:9081` | [readResourceWithDos](../docs/platform-profiles.md) | `int 0x21` |
| `0000:908f` | [readResourceWithDos](../docs/platform-profiles.md) | `int 0x21` |
| `0000:90b4` | [BrowserGame](../src/game.ts) | `int 0x10` |
| `0000:90c9` | [BrowserGame](../src/game.ts) | `int 0x10` |
| `0000:90cd` | [BrowserGame](../src/game.ts) | `int 0x10` |
| `0000:92c4` | [SpriteRenderer.paintSprite](../src/game/rendering/sprites/renderer.ts) | `out dx, ax` |
| `0000:94c1` | [SpriteRenderer.paintSprite](../src/game/rendering/sprites/renderer.ts) | `out dx, ax` |
| `0000:95fb` | [EgaRenderer.drawEgaSpans](../src/game/rendering/raster/ega.ts) | `out dx, ax` |
| `0000:9606` | [EgaRenderer.drawEgaSpans](../src/game/rendering/raster/ega.ts) | `out dx, ax` |
| `0000:9619` | [EgaRenderer.drawEgaSpans](../src/game/rendering/raster/ega.ts) | `out dx, ax` |
| `0000:9625` | [EgaRenderer.drawEgaSpans](../src/game/rendering/raster/ega.ts) | `out dx, ax` |
| `0000:9756` | [CgaRenderer.initializeCgaVideoWorkBuffers](../src/game/rendering/raster/cga.ts) | `int 0x10` |
| `0000:9760` | [CgaRenderer.initializeCgaVideoWorkBuffers](../src/game/rendering/raster/cga.ts) | `int 0x10` |
| `0000:976c` | [CgaRenderer.initializeCgaVideoWorkBuffers](../src/game/rendering/raster/cga.ts) | `int 0x10` |
| `0000:a174` | [EgaRenderer.initializeEgaVideoWorkBuffers](../src/game/rendering/raster/ega.ts) | `int 0x10` |
| `0000:a17c` | [EgaRenderer.initializeEgaVideoWorkBuffers](../src/game/rendering/raster/ega.ts) | `int 0x10` |
| `0000:a184` | [EgaRenderer.initializeEgaVideoWorkBuffers](../src/game/rendering/raster/ega.ts) | `int 0x10` |
| `0000:a18c` | [EgaRenderer.initializeEgaVideoWorkBuffers](../src/game/rendering/raster/ega.ts) | `int 0x10` |
| `0000:a194` | [EgaRenderer.initializeEgaVideoWorkBuffers](../src/game/rendering/raster/ega.ts) | `int 0x10` |
| `0000:a19c` | [EgaRenderer.initializeEgaVideoWorkBuffers](../src/game/rendering/raster/ega.ts) | `int 0x10` |
| `0000:a1a4` | [EgaRenderer.initializeEgaVideoWorkBuffers](../src/game/rendering/raster/ega.ts) | `int 0x10` |
| `0000:a1ac` | [EgaRenderer.initializeEgaVideoWorkBuffers](../src/game/rendering/raster/ega.ts) | `int 0x10` |
| `0000:a1b4` | [EgaRenderer.initializeEgaVideoWorkBuffers](../src/game/rendering/raster/ega.ts) | `int 0x10` |
| `0000:a1bc` | [EgaRenderer.initializeEgaVideoWorkBuffers](../src/game/rendering/raster/ega.ts) | `int 0x10` |
| `0000:a1c4` | [EgaRenderer.initializeEgaVideoWorkBuffers](../src/game/rendering/raster/ega.ts) | `int 0x10` |
| `0000:a1cc` | [EgaRenderer.initializeEgaVideoWorkBuffers](../src/game/rendering/raster/ega.ts) | `int 0x10` |
| `0000:a1d4` | [EgaRenderer.initializeEgaVideoWorkBuffers](../src/game/rendering/raster/ega.ts) | `int 0x10` |
| `0000:a1dc` | [EgaRenderer.initializeEgaVideoWorkBuffers](../src/game/rendering/raster/ega.ts) | `int 0x10` |
| `0000:a1e4` | [EgaRenderer.initializeEgaVideoWorkBuffers](../src/game/rendering/raster/ega.ts) | `int 0x10` |
| `0000:a1ec` | [EgaRenderer.initializeEgaVideoWorkBuffers](../src/game/rendering/raster/ega.ts) | `int 0x10` |
| `0000:a23e` | [EgaRenderer.renderEgaRectangleIntoWorkBuffer](../src/game/rendering/raster/ega.ts) | `out dx, ax` |
| `0000:a24f` | [EgaRenderer.renderEgaRectangleIntoWorkBuffer](../src/game/rendering/raster/ega.ts) | `out dx, ax` |
| `0000:a267` | [EgaRenderer.renderEgaRectangleIntoWorkBuffer](../src/game/rendering/raster/ega.ts) | `out dx, ax` |
| `0000:a2ec` | [EgaRenderer.renderEgaRectangleIntoWorkBuffer](../src/game/rendering/raster/ega.ts) | `out dx, ax` |
| `0000:a2ff` | [EgaRenderer.renderEgaRectangleIntoWorkBuffer](../src/game/rendering/raster/ega.ts) | `out dx, ax` |
| `0000:a312` | [EgaRenderer.renderEgaRectangleIntoWorkBuffer](../src/game/rendering/raster/ega.ts) | `out dx, ax` |
| `0000:a321` | [EgaRenderer.renderEgaRectangleIntoWorkBuffer](../src/game/rendering/raster/ega.ts) | `out dx, ax` |
| `0000:a32e` | [EgaRenderer.renderEgaRectangleIntoWorkBuffer](../src/game/rendering/raster/ega.ts) | `out dx, ax` |
| `0000:a339` | [EgaRenderer.renderEgaRectangleIntoWorkBuffer](../src/game/rendering/raster/ega.ts) | `out dx, ax` |
| `0000:a366` | [EgaRenderer.renderEgaRectangleIntoWorkBuffer](../src/game/rendering/raster/ega.ts) | `out dx, ax` |
| `0000:a379` | [EgaRenderer.renderEgaRectangleIntoWorkBuffer](../src/game/rendering/raster/ega.ts) | `out dx, ax` |
| `0000:a38c` | [EgaRenderer.renderEgaRectangleIntoWorkBuffer](../src/game/rendering/raster/ega.ts) | `out dx, ax` |
| `0000:a39b` | [EgaRenderer.renderEgaRectangleIntoWorkBuffer](../src/game/rendering/raster/ega.ts) | `out dx, ax` |
| `0000:a3a1` | [EgaRenderer.renderEgaRectangleIntoWorkBuffer](../src/game/rendering/raster/ega.ts) | `out dx, ax` |
| `0000:a3bf` | [EgaRenderer.renderEgaRectangleIntoWorkBuffer](../src/game/rendering/raster/ega.ts) | `out dx, ax` |
| `0000:a3f4` | [EgaRenderer.renderEgaRectangleIntoWorkBuffer](../src/game/rendering/raster/ega.ts) | `out dx, ax` |
| `0000:a4c1` | [EgaRenderer.copyEgaRectangleToVideo](../src/game/rendering/raster/ega.ts) | `out dx, ax` |
| `0000:a505` | [EgaRenderer.copyEgaRectangleToVideo](../src/game/rendering/raster/ega.ts) | `out dx, ax` |
| `0000:a55f` | [initializeTandyVideoIfAvailable](../docs/platform-profiles.md) | `int 0x10` |
| `0000:a567` | [initializeTandyVideoIfAvailable](../docs/platform-profiles.md) | `int 0x10` |
| `0000:a56f` | [initializeTandyVideoIfAvailable](../docs/platform-profiles.md) | `int 0x10` |
| `0000:a577` | [initializeTandyVideoIfAvailable](../docs/platform-profiles.md) | `int 0x10` |
| `0000:a57f` | [initializeTandyVideoIfAvailable](../docs/platform-profiles.md) | `int 0x10` |
| `0000:a587` | [initializeTandyVideoIfAvailable](../docs/platform-profiles.md) | `int 0x10` |
| `0000:a58f` | [initializeTandyVideoIfAvailable](../docs/platform-profiles.md) | `int 0x10` |
| `0000:a597` | [initializeTandyVideoIfAvailable](../docs/platform-profiles.md) | `int 0x10` |
| `0000:a59f` | [initializeTandyVideoIfAvailable](../docs/platform-profiles.md) | `int 0x10` |
| `0000:a5a7` | [initializeTandyVideoIfAvailable](../docs/platform-profiles.md) | `int 0x10` |
| `0000:a5af` | [initializeTandyVideoIfAvailable](../docs/platform-profiles.md) | `int 0x10` |
| `0000:a5b7` | [initializeTandyVideoIfAvailable](../docs/platform-profiles.md) | `int 0x10` |
| `0000:a5bf` | [initializeTandyVideoIfAvailable](../docs/platform-profiles.md) | `int 0x10` |
| `0000:a5c7` | [initializeTandyVideoIfAvailable](../docs/platform-profiles.md) | `int 0x10` |
| `0000:a5cf` | [initializeTandyVideoIfAvailable](../docs/platform-profiles.md) | `int 0x10` |
| `0000:a5d7` | [initializeTandyVideoIfAvailable](../docs/platform-profiles.md) | `int 0x10` |
| `0a97:0256` | [legacyReadSectorAndCopySignatureBytes](../docs/platform-profiles.md) | `int 0x13` |
| `0a97:0530` | [legacyPreparePatchedDirectoryRecords](../docs/platform-profiles.md) | `int 0x21` |
| `0a97:053e` | [legacyPreparePatchedDirectoryRecords](../docs/platform-profiles.md) | `int 0x21` |
| `0a97:0550` | [legacyPreparePatchedDirectoryRecords](../docs/platform-profiles.md) | `int 0x21` |
