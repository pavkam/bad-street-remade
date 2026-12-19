# Gameplay

[Documentation](../README.md)

Fight your way to the right. Walking brings the next part of the street into view and can bring more trouble with it. When the street stops moving, look for a guard. If the guard keeps getting help, deal with the guard first.

## Look up a rule

| Question                                           | Where to look                                                                                          |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| What do the teeth and underpants mean?             | [Reading the panel](modes.md#reading-the-panel)                                                        |
| How do I start, move and choose attacks?           | [Play modes](modes.md) and [controls](units/player.md)                                                 |
| Who acts first, and why did a punch miss?          | [Units](units/index.md) and [how a hit lands](units/combat.md)                                         |
| What can I do about a rider, a bulldog or a bomb?  | [Enemies](units/enemies.md) and [weapons and pickups](units/objects.md)                                |
| Why has the view stopped moving?                   | [Streets](streets/index.md), [scrolling](streets/scrolling.md) and [encounters](streets/encounters.md) |
| Where will my next life start?                     | [Checkpoints, deaths and clears](streets/checkpoints.md)                                               |
| How can a clear earn an extra life?                | [Scoring and high scores](scoring.md)                                                                  |
| Why did the music stop, and what will I hear next? | [Music](music/index.md) and [effect priorities](music/effects.md)                                      |

## Play a game

Choose a starting street and follow the [route](streets/index.md#following-the-route). Your [attacks](units/player.md#attacks-by-street) change as you move from street to street.

```mermaid
flowchart TD
    Start[Choose a street and players] --> Enter[Enter the street]
    Enter --> Fight[Advance and fight]
    Fight -->|Street cleared| Bonus[Check for a time bonus]
    Bonus --> Next[Advance to the next street]
    Next --> Enter
    Fight -->|Life lost| Lives{Anyone still playing?}
    Lives -->|Yes| Turn[Resume the next turn]
    Turn --> Enter
    Lives -->|No| Menu[Return to the menu]
    Menu --> Start
```

A clear usually keeps the same player in control. A death can pass the turn. When both happen together, the [order of events at the gate](streets/checkpoints.md#losing-a-life-at-the-gate) determines what the player keeps.

The timing diagrams show the order of events and what happens together. Read them from top to bottom. Spacing carries no timing information.
