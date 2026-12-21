# Weapons and pickups

[Gameplay](../index.md) › [Units](index.md)

Weapons, flying attacks and pickups compete for the same place. While a blade is out, Granny can fail to launch her purse. A floating heart can prevent a ball from appearing. A failed throw ends that attempt. A [street entrance](../streets/encounters.md#when-an-entrance-is-blocked) can wait for room instead.

## Attacks that stay with the fighter

The [thug's blade](enemies.md#thug) stays in his hand and reaches ahead of the swing. It takes the shared weapon space until the cut ends. A crossing slash can cut on the way out and back. The [black belt's blasts](enemies.md#black-belt) strike in place and can hit again. Both attacks disappear when their owner changes moves. The [gorilla](enemies.md#gorilla) needs the same space to swing. Even if you knock him back, a swing he has already started can still hit you where it began.

## Things that fly free

[Granny's purse](enemies.md#granny) flies straight. The [dribbler's shot](enemies.md#dribbler) and the gorilla's banana can rise and fall unpredictably. Once launched they travel on their own until they hit or leave the play area. A weapon can outlast the enemy who launched it and delay a [street clear](../streets/checkpoints.md#clearing-a-street).

## Heart or bomb

[Shorty](enemies.md#shorty) can try a bomb first. Once a bomb is out, there's no room for a heart. If he skips the bomb, he can offer a heart instead. If another object already occupies the shared place, he drops nothing.

```mermaid
flowchart TD
    Coat[Shorty opens his coat] --> Space{Room for a drop?}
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

### Small talk

Someone is often muttering a word about the fight. The player grumbles after a fall, puzzles over a swing at thin air, sighs when left standing about, frets when a bomb arrives, grunts as he hoists an enemy up and crows over a beaten one. Enemies greet him, gloat over a hit, protest at being struck and gape when he jumps over them, each in their own words. The Biker is too fast to chat and Invisible Shorty stays discreet.

These bubbles are only pictures. They take no room on the street, change no hit, score or timing and draw from their own random numbers. There is at most one, on screen for about 1.9 seconds. It pops up over the speaker, then bobs and rises without following them, stops short of the panel and blinks out. A street opens in silence for 2 seconds, stays quiet for 3 seconds after each bubble and gives each speaker 9 seconds off. When 3 to 8 more seconds, drawn by lot, pass with nothing to remark on, one of the enemies still standing heckles. No word comes twice running while the speaker has another. A prompt can pass without a word, and an enemy crowding the player keeps quiet so its words are not taken for his. Whoever stands too near the right edge for a bubble stays quiet too. In steady fighting that is some six bubbles a minute. Granny's and the bulldog's own bubbles take precedence.
