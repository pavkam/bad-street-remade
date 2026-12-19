# Starting a game and taking turns

[Gameplay](index.md)

Click **Play** to open the game. After the splash and title, the menu offers a starting street and a player count. Press **1** to cycle through available streets, **2** to switch modes and **3** or [Attack](units/player.md) to start. At first only the opening streets are available. Following the [street route](streets/index.md) expands the choice through Street Seven. Returning to the menu keeps your selection and the streets you've unlocked.

Press **4** to browse the [high scores](scoring.md). The demo waits while you read. Press **1** to return to the same choices.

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

Leave the menu idle and a demonstration starts on the opening street. The game chooses gestures at random, favoring some moves and holding some longer than others. An unfinished gesture can carry into the next demonstration. The demo skips the stage card and the normal player countdown. A key press or Attack can return you to the menu. If the demo runs its course or the fighter dies, it shows the [score table](scoring.md#high-scores) without entering a score.

## Leaving and restarting

During play, **1** leaves for the menu. **Ctrl-X** stops the game. Clicking **Restart** after that resets the menu choices, unlocked streets and high scores. Losing keyboard focus releases the held controls. The [sound switches](music/index.md#sound-switches) work during play and on the menu.
