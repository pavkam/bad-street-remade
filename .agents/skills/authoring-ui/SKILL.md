---
name: authoring-ui
description: Build or change the Bad Street title, pause menu, controls, score table, initials, stage cards, HUD, UI artwork or browser input. Use for layout, hover and click mapping, keyboard focus, pause behavior, responsive drawing and visual regressions.
---

# Author a game screen

Work from the repository root. Read [the picture pipeline](../../../docs/architecture.md#the-picture), [the art direction](../../../docs/art-direction.md) and [the visual checks](../../../tests/browser-e2e/README.md). Capture both the affected screen and the screen before or after it. Use [verifying-gameplay](../verifying-gameplay/SKILL.md) when a screen change affects combat, time or the camera.

## Choose the owner

- [Menu](../../../src/lobby/menu.ts) builds the rows, displayed values, action names, selected bar and pointer hit areas together. [Lobby](../../../src/lobby/lobby.ts) handles navigation and commits choices. Update the action union, row list and handler together. Share the main and pause choices. Keep destructive choices behind confirmation with Cancel selected. A picture that leads off the page, like the cat on the title menu, is a `link` of the menu: the browser game opens it inside the click itself, since a browser refuses a new tab later.
- [Key choice](../../../src/lobby/key-choice.ts) owns the player's keys: it sets the [keyboard](../../../src/game/keyboard.ts) and keeps the choice [in the browser](../../../src/lobby/browser-keys.ts). Add a set, or a rule about which keys are possible, in [key sets](../../../src/lobby/key-sets.ts). Menus read `nextPress()`, so that the player's keys work there beside the arrows. The [key picture](../../../src/lobby/key-picture.ts) draws the teeth.
- [High scores](../../../src/lobby/high-scores.ts) owns the table, the initials and the Share bubble. The browser game passes it [the scores kept in the browser](../../../src/lobby/browser-scores.ts) and does the sharing inside the click or key press, as browsers demand. Exercise typing, deletion, confirmation, timeout and returning to the invoking screen.
- [HUD](../../../src/hud/hud.ts) receives explicit updates through [Hud](../../../src/hud/index.ts). Pass the opponent unit to `showStamina`: its declaration has the portrait to draw. Draw from local state. Advance warning and portrait animations only on updates. Check an empty opponent row, a change of opponent and a new game after another.
- [Game](../../../src/game/game.ts) queues cards, draws the playfield followed by the HUD and owns presentation timing. Keep drawing free of simulation updates. [Browser game](../../../src/browser-game.ts) owns DOM listeners, focus and mapping client positions through the current canvas bounds.

## Draw and interact

For a still screen, queue a card when a choice or value changes. The next frame presents it. A menu already waiting in the lobby loop uses that loop's frame wait.

```ts
game.showCard([{ x: 23, top: 24, text: 'CONTROLS', align: 'centre' }], (screen) =>
  screen.draw(0, 0, game.assets.menu, { width: 100, height: 100 }),
);
await game.waitFrame();
```

Use [ScreenLine](../../../src/game/index.ts) and [Surface](../../../src/rendering/index.ts) in percentages for cards. Use `surface.draw(x, y, image, options)` or `surface.draw(x, y, font, text, options)` inside an existing view. Keep the HUD boundary fixed during a shake. Check the smallest canvas and a larger one. A resize changes presentation only.

Start new art with the neighboring [indexed PNGs](../../../assets/README.md). Keep live text, selection, health and scores out of the backdrop. Register screen images in [the artwork build](../../../tools/build/shipped-artwork.mjs). HUD art is imported directly by the HUD. Check the longest text, the player label and disabled settings against the final picture.

Use queued presses for menu actions and held buttons for play. Enter and either Ctrl attack and select; Ctrl counts in a menu only when let go on its own, so browser shortcuts stay with the browser. Confirm hover, activation, left and right changes, Escape and returning to the parent row. Release held controls on blur and menu transitions. Verify a paused street remains still and that resume does not fire the key used to confirm.

## Check the result

```sh
npm run build
node tools/gates/test-files.mjs tests/menu.test.mjs tests/pause-menu.test.mjs "tests/hud-*.test.mjs" tests/name-entry.test.mjs tests/high-score-exit.test.mjs tests/session-lifecycle.test.mjs
npx playwright test --config tests/browser-e2e/playwright.config.mjs menu.spec.mjs hud.spec.mjs viewport.spec.mjs
```

Use [menu captures](../../../tests/browser-e2e/menu.spec.mjs) and [HUD captures](../../../tests/browser-e2e/hud.spec.mjs) as templates. Advance the test clock, send a complete press and release, and check a specific visible fact independently of the Node comparison. Reuse a surface to expose stale pixels. Inspect the PNGs under `test-results/browser` at display size. Save before and after pictures outside that directory between runs. Follow [project verification](../../../AGENTS.md#verification) for the final change.
