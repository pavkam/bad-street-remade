# Writes whose nominated address overlaps code

Direct writes under the normal DS assumption are self-modification candidates. Indexed displacements alone do not establish the effective address. Preserve instruction-field aliases and investigate the exact bytes changed before translating these as ordinary globals.

| Candidate | Writer | Site | Instruction | Indexed |
| --- | --- | --- | --- | --- |
| [g_0000_0002](globals/g_0000_0002.md) | [CgaRenderer.renderCgaRectangleIntoWorkBuffer](../src/game/rendering/raster/cga.ts) | `0000:9a28` | `mov byte ptr [di + 2], al` | True |
| [g_0000_0002](globals/g_0000_0002.md) | [EgaRenderer.renderEgaRectangleIntoWorkBuffer](../src/game/rendering/raster/ega.ts) | `0000:a441` | `mov byte ptr [di + 2], al` | True |
| [g_0000_0002](globals/g_0000_0002.md) | [renderTandyRectangleIntoWorkBuffer](../docs/platform-profiles.md) | `0000:a84e` | `mov byte ptr [di + 2], al` | True |
| [g_0000_00a0](globals/g_0000_00a0.md) | [CgaRenderer.renderCgaRectangleIntoWorkBuffer](../src/game/rendering/raster/cga.ts) | `0000:97a4` | `mov byte ptr [si + 0xa0], al` | True |
| [g_0000_0003](globals/g_0000_0003.md) | [CgaRenderer.renderCgaRectangleIntoWorkBuffer](../src/game/rendering/raster/cga.ts) | `0000:9a3e` | `mov byte ptr [di + 3], al` | True |
| [g_0000_0003](globals/g_0000_0003.md) | [CgaRenderer.renderCgaRectangleIntoWorkBuffer](../src/game/rendering/raster/cga.ts) | `0000:9a79` | `mov byte ptr [di + 3], al` | True |
| [g_0000_0003](globals/g_0000_0003.md) | [EgaRenderer.renderEgaRectangleIntoWorkBuffer](../src/game/rendering/raster/ega.ts) | `0000:a44b` | `mov byte ptr [di + 3], al` | True |
| [g_0000_0003](globals/g_0000_0003.md) | [EgaRenderer.renderEgaRectangleIntoWorkBuffer](../src/game/rendering/raster/ega.ts) | `0000:a479` | `mov byte ptr [di + 3], al` | True |
| [g_0000_0003](globals/g_0000_0003.md) | [renderTandyRectangleIntoWorkBuffer](../docs/platform-profiles.md) | `0000:a85b` | `mov byte ptr [di + 3], al` | True |
| [g_0000_0003](globals/g_0000_0003.md) | [renderTandyRectangleIntoWorkBuffer](../docs/platform-profiles.md) | `0000:a88d` | `mov byte ptr [di + 3], al` | True |
| [g_0000_0001](globals/g_0000_0001.md) | [CgaRenderer.renderCgaRectangleIntoWorkBuffer](../src/game/rendering/raster/cga.ts) | `0000:9a15` | `mov byte ptr [di + 1], al` | True |
| [g_0000_0001](globals/g_0000_0001.md) | [EgaRenderer.renderEgaRectangleIntoWorkBuffer](../src/game/rendering/raster/ega.ts) | `0000:a43a` | `mov byte ptr [di + 1], al` | True |
| [g_0000_0001](globals/g_0000_0001.md) | [renderTandyRectangleIntoWorkBuffer](../docs/platform-profiles.md) | `0000:a844` | `mov byte ptr [di + 1], al` | True |
| [g_0000_00a1](globals/g_0000_00a1.md) | [CgaRenderer.renderCgaRectangleIntoWorkBuffer](../src/game/rendering/raster/cga.ts) | `0000:9a1d` | `mov byte ptr [di + 0xa1], al` | True |
| [g_0000_00a2](globals/g_0000_00a2.md) | [CgaRenderer.renderCgaRectangleIntoWorkBuffer](../src/game/rendering/raster/cga.ts) | `0000:9a30` | `mov byte ptr [di + 0xa2], al` | True |
| [g_0000_00a3](globals/g_0000_00a3.md) | [CgaRenderer.renderCgaRectangleIntoWorkBuffer](../src/game/rendering/raster/cga.ts) | `0000:9a46` | `mov byte ptr [di + 0xa3], al` | True |
| [g_0000_00a3](globals/g_0000_00a3.md) | [CgaRenderer.renderCgaRectangleIntoWorkBuffer](../src/game/rendering/raster/cga.ts) | `0000:9a81` | `mov byte ptr [di + 0xa3], al` | True |
