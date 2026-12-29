# Points, extra lives and high scores

[Gameplay](index.md)

Fighters award points as they react to [particular blows](units/combat.md). Different moves take different amounts of stamina and pay different scores. Swinging, repeated knee drives and a struggle in a [fight cloud](units/combat.md#holds-and-releases) earn points in rounds. Once the victim runs out of stamina, the motion can continue without more scoring rounds. Release the command to finish. The swing pays a separate finishing award. Knocking someone away can give you breathing room without scoring. [Bomb throws, heart pickups](units/objects.md#heart-or-bomb) and motorcycle crashes have their own awards. The score rolls over when its display fills.

## Extra lives

You start with a full stock. When points are awarded, the resulting score is checked against two ranges: 50,000 to 59,999 and 100,000 to 109,999. If it falls inside one and you hold fewer than five lives, you earn a life. Jumping straight over the range misses it. Staying inside it can earn more lives on later awards until you're full. Earning a life rings the [award fanfare](music/effects.md#the-award-fanfare) along with whatever else is sounding.

## Time bonus

A clear pays ten points for every second left on the clock.

The game pays the bonus in ten rounds, adding the ones, tens and hundreds separately. Each addition can earn a life. Earning a life on the ones adds 5000 points to the tens. A round that gives a life also resets the remaining round count to the new stock of lives, counting the current round. This is why the score change can differ from the multiplication shown on the completion card.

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

When you run out of lives, or win by clearing the last street, the table inserts your score ahead of the first lower score. Ties stay behind the existing entries. If nobody scores lower, there's no new entry. Type up to three letters or digits for initials, use Backspace to correct them and Enter or Attack to finish. Punches still flying when the last life goes don't count: with no letter typed, Attack only finishes after half a second without one. The finished table then waits half a minute for you to look at it and share your score. Attack again, or click the button under it, to go on to the menu. **Esc** and the [**1** key](modes.md#leaving-and-restarting) also end entry, so a **1** can't be part of your name. Waiting too long keeps what you've typed, with a question mark for a blank name.

Your scores stay in the browser, so they are still on the table the next time you play, even after **Quit**. They never leave your computer unless you share one. Clearing the site's data removes them, and a browser that stores nothing, as some do in a private window, forgets them when you close the page. God mode's endless lives earn no place on the table.

### Tell everyone

Granny shouts **Share!** from the finished table. Click the bubble or press **S** (unless you [fight with that key](units/player.md#choosing-your-keys)) to send your score with a link to the game. On a phone, and in browsers that have one, this opens the usual share sheet. Elsewhere it copies the message, and the bubble tells you to paste it. **High Scores** on either menu shares the best score you've made. The table a new game starts with isn't yours, so there's nothing to share before your first entry.
