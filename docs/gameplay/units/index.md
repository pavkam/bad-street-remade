# Units on the street

[Gameplay](../index.md)

A unit is something that acts on the street. Your fighter, a flying purse and a bobbing heart can all move, react and leave independently. Even the speech bubble of a granny or a bulldog takes up room until it disappears. The [small talk](objects.md#small-talk) bubbles are only pictures.

| Follow                            | Rules                                                                          |
| --------------------------------- | ------------------------------------------------------------------------------ |
| [Your fighter](player.md)         | Walking, jumping, facing and which attacks you have on each street             |
| [Hits and holds](combat.md)       | Who a blow reaches, who can react and when a hold ends                         |
| [Enemies](enemies.md)             | How each opponent approaches, attacks and responds                             |
| [Weapons and pickups](objects.md) | What flies freely, what stays with its owner and what you can collect or throw |

## One page each

- [Player](player.md)
- [Thug](thug.md)
- [Granny](granny.md)
- [Shorty](shorty.md)
- [Invisible Shorty](invisible-shorty.md)
- [Bruiser](bruiser.md)
- [Dribbler](dribbler.md)
- [Biker](biker.md)
- [Black Belt](black-belt.md)
- [Gorilla](gorilla.md)
- [Bulldog](bulldog.md)
- [Businessman](businessman.md)
- [Old man](old-man.md)
- [Cat lady](cat-lady.md)
- [Cat](cat.md)
- [Pimp](pimp.md)
- [Street girl](street-girl.md)
- [Basketball](basketball.md)
- [Granny's purse](granny-purse.md)
- [Brick phone](brick-phone.md)
- [Pimp's hat](pimp-hat.md)
- [Stiletto](stiletto.md)
- [Banana](banana.md)
- [Bomb](bomb.md)
- [Flying heart](flying-heart.md)
- [Speech bubbles](speech-bubbles.md)

## Who acts first

The newest arrival acts first and the player acts last. A [strike](combat.md#choosing-a-target) checks potential targets in that same order. The picture draws older arrivals first, then newer arrivals, then the player on top. The drawing order can hide part of an opponent who's still able to hit you.

Suppose a thug approaches, then Granny joins him.

```mermaid
sequenceDiagram
    participant M as Thug
    participant G as Granny
    participant P as Player
    Note over M,P: Both enemies are present
    G->>G: Act first as the newer arrival
    M->>M: Continue the earlier approach
    P->>P: Act last
    Note over M,P: Draw the thug, then Granny, then the player
```

Each move is a sequence of poses. A pose can last, slide, turn, lift a fighter or briefly leave them invisible. A reaction can replace a move or interrupt it and let it resume where it stopped. A fighter shoved back by a blow slides into the new spot over about a third of a second. Only the picture trails: the next hit is judged from where the shove put them. [Scrolling](../streets/scrolling.md) shifts everyone together while their individual moves continue.

## Who is still in play

Going out of view can leave a unit active. An offscreen fighter can still take up [room for an arrival](../streets/encounters.md#room-on-the-street). Even after the last fighter leaves, a loose object can delay the [end of the street](../streets/checkpoints.md#clearing-a-street).
