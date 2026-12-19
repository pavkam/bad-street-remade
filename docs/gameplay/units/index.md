# Units on the street

[Gameplay](../index.md)

A unit is something that acts on the street. Your fighter, a flying purse and a bobbing heart can all move, react and leave independently. Even a speech bubble takes up room until it disappears.

| Follow                            | Rules                                                                          |
| --------------------------------- | ------------------------------------------------------------------------------ |
| [Your fighter](player.md)         | Walking, jumping, facing and which attacks you have on each street             |
| [Hits and holds](combat.md)       | Who a blow reaches, who can react and when a hold ends                         |
| [Enemies](enemies.md)             | How each opponent approaches, attacks and responds                             |
| [Weapons and pickups](objects.md) | What flies freely, what stays with its owner and what you can collect or throw |

## Who acts first

The newest arrival acts first and the player acts last. A [strike](combat.md#choosing-a-target) checks potential targets in that same order. The picture draws older arrivals first, then newer arrivals, then the player on top. The drawing order can hide part of an opponent who's still able to hit you.

Suppose a mafioso approaches, then Granny joins him.

```mermaid
sequenceDiagram
    participant M as Mafioso
    participant G as Granny
    participant P as Player
    Note over M,P: Both enemies are present
    G->>G: Act first as the newer arrival
    M->>M: Continue the earlier approach
    P->>P: Act last
    Note over M,P: Draw the mafioso, then Granny, then the player
```

Each move is a sequence of poses. A pose can last, slide, turn, lift a fighter or briefly leave them invisible. A reaction can replace a move or interrupt it and let it resume where it stopped. [Scrolling](../streets/scrolling.md) shifts everyone together while their individual moves continue.

## Who is still in play

Going out of view can leave a unit active. An offscreen fighter can still take up [room for an arrival](../streets/encounters.md#room-on-the-street). Even after the last fighter leaves, a loose object can delay the [end of the street](../streets/checkpoints.md#clearing-a-street).
