# Starting a game and taking turns

[Gameplay](index.md)

Open the page to see the title credits. Press a key to skip them or wait three seconds for the main menu. Click or tap an item, or use **Up** and **Down** to move the yellow bar. **Enter** selects the highlighted item. **Left** and **Right** change the stage, player count or audio setting. Choose **Start Game** when you're ready.

Browsers keep sound off until you interact with the page, so the game plays silently until your first key press or tap. That press or tap also reaches the game.

The first three streets are available at the start. Following the [street route](streets/index.md) expands the choice through Street Seven. Returning to the menu keeps your selection and the streets you've unlocked.

## Pausing

Press **Esc** during a stage to pause, including while the street scrolls in. The clock stops and both fighters hold their positions. The [sound switches](music/index.md#sound-switches), [controls](units/player.md) and [high scores](scoring.md) work here and on the main menu. You can take as long as you like on these pages. Press **Esc** to go back. Choose **Resume** or press **Esc** on the pause menu to pick up where you left off.

## Reading the panel

The brawler's face marks the active side. Each pair of yellow underpants on the line is a life. The square teeth show your stamina and the fangs show the current opponent's. Losing stamina knocks teeth out. If the opponent's row disappears, the panel has stopped tracking them. The dynamite fuse flashes with the low-time warning. See the [scoreboard illustrations and their rules](../art-direction.md#the-scoreboard-has-teeth).

## Solo play

You keep playing through clears and restarts until you run out of lives. The other side of the panel can show the [high-score leader](scoring.md#high-scores).

## Two players

Both start at the selected street and share the controls in turn. Each keeps a separate score, lives, stage, street, checkpoint and progress toward [Granny's purse](units/enemies.md#granny). Clearing a street lets you keep the turn. Losing a life passes control to the other player if they still have lives. An eliminated player gets a [high-score check](scoring.md#high-scores) before the survivor continues alone.

```mermaid
sequenceDiagram
    participant A as First player
    participant B as Second player
    Note over A,B: Both start on the selected street
    A->>A: Clear a street and keep playing
    A->>A: Reach a checkpoint on the next street
    A->>B: Lose a life and pass control
    B->>B: Begin at the selected street
    B->>A: Lose a life while the other player still has lives
    A->>A: Resume from the saved checkpoint
```

In this example the first player returns with fresh stamina and a [shorter clock](streets/checkpoints.md#restarting). Passing control also affects the [time bonus](scoring.md#time-bonus).

## Demo

Leave the main menu idle for nine seconds and a demonstration starts on the opening street. The game chooses gestures at random, favoring some moves and holding some longer than others. An unfinished gesture can carry into the next demonstration. The demo skips the stage card and the normal player countdown. If the demo runs its course or the fighter dies, it shows the [score table](scoring.md#high-scores) without entering a score. Press any game key during the demo or the standings to return to the menu. Press **Enter** again to start playing.

## Leaving and restarting

To leave a fight, press **Esc**, choose **Main Menu**, then confirm **End Game**. This gives up your current run. **Cancel** takes you back to the pause menu. **Quit** on the main menu goes back to the opening credits as a new game, which resets the menu choices, unlocked streets and high scores. Losing keyboard focus releases the held controls.
