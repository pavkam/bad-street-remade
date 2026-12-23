# Points, extra lives and high scores

[Gameplay](index.md)

Fighters award points as they react to [particular blows](units/combat.md). Different moves take different amounts of stamina and pay different scores. Swinging, repeated knee drives and a struggle in a [fight cloud](units/combat.md#holds-and-releases) earn points in rounds. Once the victim runs out of stamina, the motion can continue without more scoring rounds. Release the command to finish. The swing pays a separate finishing award. Knocking someone away can give you breathing room without scoring. [Bomb throws, heart pickups](units/objects.md#heart-or-bomb) and motorcycle crashes have their own awards. The score rolls over when its display fills.

## Extra lives

You start with a full stock. When points are awarded, the resulting score is checked against special score ranges. If it falls inside a range and there's room, you earn a life. Jumping straight over the range misses it. Staying inside it can earn more lives on later awards until you're full. Earning a life rings the [award fanfare](music/effects.md#the-award-fanfare) along with whatever else is sounding.

## Time bonus

A clear pays for time left on the clock.

The game pays the bonus in rounds, adding the ones, tens and hundreds separately. Each addition can earn a life. Earning a life on the ones adds extra points to the tens. A round that gives a life also resets the remaining round count to the new stock of lives, counting the current round. This is why the score change can differ from the multiplication shown on the completion card.

```mermaid
flowchart TD
    Round[Add the ones] -->|Life earned| Extra[Add the tens with extra points]
    Round -->|No life earned| Tens[Add the tens]
    Extra --> Hundreds[Add the hundreds]
    Tens --> Hundreds
    Hundreds -->|Life earned this round| Reset[Reset rounds to lives held]
    Hundreds -->|No life earned| Count[Count this round]
    Reset --> Count
    Count -->|Rounds left| Round
    Count -->|Finished| Done[Show the score]
```

Even with an [empty clock](streets/checkpoints.md#running-out-of-time), those checks still run. If your score is already in a life range and you have room, you can earn a life and extra points.

## High scores

When you run out of lives, or win by clearing the last street, the table inserts your score ahead of the first lower score. Ties stay behind the existing entries. If nobody scores lower, there's no new entry. Type letters or digits for initials, use Backspace to correct them and Enter or Attack to finish. Punches still flying when the last life goes don't count: with no letter typed, Attack only finishes after half a second without one. The finished table then stays up for about five seconds, or until you attack again. The [leave key](modes.md#leaving-and-restarting) also ends entry. Waiting too long keeps what you've typed, with a question mark for a blank name. The table keeps the new score when you return to the menu.
