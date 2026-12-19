# Weapons and pickups

[Gameplay](../index.md) › [Units](index.md)

Weapons, flying attacks and pickups compete for the same place. While a blade is out, Granny can fail to launch her purse. A floating heart can prevent a ball from appearing. A failed throw ends that attempt. A [street entrance](../streets/encounters.md#when-an-entrance-is-blocked) can wait for room instead.

## Attacks that stay with the fighter

The [mafioso's blade](enemies.md#mafioso) stays in his hand and reaches ahead of the swing. It takes the shared weapon space until the cut ends. A crossing slash can cut on the way out and back. The [karate guy's blasts](enemies.md#karate-guy) strike in place and can hit again. Both attacks disappear when their owner changes moves. The [gorilla](enemies.md#gorilla) needs the same space to swing. Even if you knock him back, a swing he has already started can still hit you where it began.

## Things that fly free

[Granny's purse](enemies.md#granny) flies straight. The [basket baller's shot](enemies.md#basket-baller) and the gorilla's banana can rise and fall unpredictably. Once launched they travel on their own until they hit or leave the play area. A weapon can outlast the enemy who launched it and delay a [street clear](../streets/checkpoints.md#clearing-a-street).

## Heart or bomb

The [ticket scalper](enemies.md#ticket-scalper) can try a bomb first. Once a bomb is out, there's no room for a heart. If he skips the bomb, he can offer a heart instead. If another object already occupies the shared place, he drops nothing.

```mermaid
flowchart TD
    Coat[Scalper opens his coat] --> Space{Room for a drop?}
    Space -->|No| None[Leave empty-handed]
    Space -->|Yes| Choice{Try the bomb?}
    Choice -->|Yes| Fuse[Bomb sputters]
    Choice -->|No| Heart[Heart bobs]
    Fuse -->|Low grab in time| Bounce[Bounce away for points]
    Fuse -->|Fuse burns down| Blast[Shake and blast]
    Heart -->|Touch| Heal[Restore stamina and score]
    Heart -->|Miss| Leave[Heart leaves]
```

Touch the heart to refill stamina and earn [points](../scoring.md). The [award chord](../music/effects.md#the-award-chord) also plays for an extra life. Reach the sputtering bomb with [Down and Attack](player.md#attacks-by-street) to send it bouncing away for points. Otherwise the fuse burns down, the street [shakes](../streets/scrolling.md#shaking-the-view) and the blast can throw you off your feet.

## Speech bubbles

A bubble can mark progress toward Granny's next throw, her show of the purse or a successful grab on the bulldog. Bubbles use [overhead space](../streets/encounters.md#room-on-the-street) and can disappear when a taller fighter needs it.
