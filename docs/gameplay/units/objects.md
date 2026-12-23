# Weapons and pickups

[Gameplay](../index.md) › [Units](index.md)

Weapons, flying attacks and pickups compete for the same place. While a blade is out, Granny can fail to launch her purse. A floating heart can prevent a ball from appearing. A failed throw ends that attempt. A [street entrance](../streets/encounters.md#when-an-entrance-is-blocked) can wait for room instead.

## Attacks that stay with the fighter

The [thug's blade](enemies.md#thug) stays in his hand and reaches ahead of the swing. It takes the shared weapon space until the cut ends. A crossing slash can cut on the way out and back. The [black belt's blasts](enemies.md#black-belt) strike in place and can hit again. Both attacks disappear when their owner changes moves. The [gorilla](enemies.md#gorilla) needs the same space to swing. Even if you knock him back, a swing he has already started can still hit you where it began.

## Things that fly free

Pages: [Granny's purse](granny-purse.md), [brick phone](brick-phone.md), [stiletto](stiletto.md), [basketball](basketball.md), [banana](banana.md).

[Granny's purse](enemies.md#granny) flies straight. So do the businessman's phone and the street girl's shoe. The [dribbler's shot](enemies.md#dribbler) and the gorilla's banana drop as they go, faster or slower from throw to throw. Once launched they travel on their own until they hit or leave the play area. A weapon can outlast the enemy who launched it and delay a [street clear](../streets/checkpoints.md#clearing-a-street).

## Heart or bomb

Pages: [flying heart](flying-heart.md), [bomb](bomb.md).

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

Touch the heart to refill stamina and earn 1000 [points](../scoring.md). The [award fanfare](../music/effects.md#the-award-fanfare) also plays for an extra life. Reach the sputtering bomb with [Down and Attack](player.md#attacks-by-street) to send it bouncing away for 500. Otherwise the fuse burns down, the street [shakes](../streets/scrolling.md#shaking-the-view) and the blast can throw you off your feet.

## Speech bubbles

[Speech bubbles in full](speech-bubbles.md).

Some bubbles belong to a move. They take [overhead space](../streets/encounters.md#room-on-the-street) and can disappear when a taller fighter needs it.

| Bubble                                        | What it means                                                       |
| --------------------------------------------- | ------------------------------------------------------------------- |
| **BRUTE!**                                    | You have hit grannies, and [Granny](granny.md) is likelier to throw |
| **!**                                         | Granny is showing off her purse                                     |
| **NICE DOG!**                                 | You have grabbed the [bulldog](bulldog.md) and sent it away         |
| **GOOD KITTY!**                               | You have caught the [cat](cat.md)                                   |
| **HERE KITTY!**                               | The [cat lady](cat-lady.md) is calling it                           |
| **DAMN KIDS!**                                | The [old man](old-man.md) is about to use his cane                  |
| **CANDY!**, **KARMA!**, **BAMBI!**, **ROXY!** | The [pimp](pimp.md) is calling a girl                               |

### Small talk

Someone is often muttering a word about the fight. The player grumbles after a fall, puzzles over a swing at thin air, sighs when left standing about, frets when a bomb arrives, grunts as he hoists an enemy up and crows over a beaten one. Enemies greet him, gloat over a hit, protest at being struck and gape when he jumps over them, each in their own words. The Biker is too fast to chat, and the cat only yowls, but you notice them like the rest.

These bubbles are only pictures. They take no room on the street, change no hit, score or timing and draw from their own random numbers. There is at most one, on screen for a couple of seconds. It pops up over the speaker, then bobs and rises from that spot on the street while the speaker walks on, stops short of the panel and shrinks away. A street opens with a moment of silence, stays quiet for a few seconds after each bubble and gives each speaker a longer rest. When a few more seconds, never quite the same number, pass with nothing to remark on, one of the enemies still standing heckles. No word comes twice running while the speaker has another. A prompt can pass without a word, and an enemy crowding the player keeps quiet so its words are not taken for his. Whoever stands too near the right edge for a bubble stays quiet too. In steady fighting that is a bubble every several seconds. Nobody starts small talk while one of the bubbles above is up; a remark already in the air finishes.

| When                                              | Who speaks | What they might say                                 |
| ------------------------------------------------- | ---------- | --------------------------------------------------- |
| You are knocked flat                              | You        | oof, ugh, ow                                        |
| Your blow hits thin air, with nobody near         | You        | ???, huh                                            |
| You stand ready for a few seconds                 | You        | meh, hmph                                           |
| A bomb appears                                    | You        | yikes, zoinks, nope                                 |
| You have just beaten an enemy                     | You        | ha, meh                                             |
| You hoist an enemy overhead                       | You        | hmph, oi, ha                                        |
| An enemy walks on, is hurt, is beaten or hits you | The enemy  | [Their own words](enemies.md#the-cast)              |
| You jump over an enemy                            | The enemy  | [Their own words](enemies.md#the-cast)              |
| Nothing has happened for a while                  | An enemy   | A heckle, [in their own words](enemies.md#the-cast) |
