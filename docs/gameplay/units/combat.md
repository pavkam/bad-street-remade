# How a hit lands

[Gameplay](../index.md) › [Units](index.md)

A strike uses the positions and poses both fighters last showed. The edge of the opponent nearest the attacker must be within reach, and the blow must overlap the vulnerable part of the pose in height. A crouch, jump or turn can put the vulnerable part of a fighter outside the blow. Simply touching another fighter does no damage. Moves such as a roll or a charge test for a hit as they travel.

## Choosing a target

Enemies strike the player. Only the [old man](old-man.md) is less choosy: his cane lands on everybody in front of it. The player can strike enemies and a burning [bomb](bomb.md). A strike tries the [newest arrival first](index.md#who-acts-first) and stops at the first opponent in reach who can take that hit. A move with several striking poses can try again. Someone in a protected reaction can be passed over. A fighter who has no response to a particular blow also lets it pass. So does the [Dribbler](dribbler.md) when a move goes for the head, because his is out of reach.

```mermaid
flowchart TD
    Start[Try a strike] --> More{Another target?}
    More -->|No| Miss[Miss]
    More -->|Yes| Eligible{Accepts the hit?}
    Eligible -->|No| More
    Eligible -->|Yes| Range{In range?}
    Range -->|No| More
    Range -->|Yes| Hit[React and stop searching]
```

A blow reaching across the [wrap beyond the visible street](../streets/scrolling.md#at-the-edges) misses. A hit can change the [enemy stamina bar](../streets/scrolling.md#the-status-panel) as soon as the player makes contact.

## Holds and releases

A catch links the fighters. The victim lines up with the attacker, then reacts to the hold, its release or an interruption. This is why a throw can keep moving someone after the first contact. Breaking the hold by starting another action can let the victim recover without the usual finish. A bomb that goes off under you ends your hold too, and whoever you were holding gets back up. An overhead struggle can turn into a fight cloud. Each round in the cloud can take stamina and [earn points](../scoring.md).

On [Street Four](../streets/index.md#street-four), Up and Attack can start an overhead struggle. Here's how a successful hold unfolds when there's [room overhead](../streets/encounters.md#room-on-the-street).

```mermaid
sequenceDiagram
    participant P as Player
    participant F as Fighter
    participant S as Sound
    P->>F: Catch the fighter
    P->>S: Grab
    P->>F: Heave overhead
    loop While the command stays held
        P->>S: Whoosh with each turn of the arms
        P->>F: Keep the fighter overhead
        F->>F: Struggle in the cloud
    end
    P->>S: Stop the whoosh, throw with a swish and a thud
    P->>F: Release and throw
    F->>F: Travel toward the edge
```

A target who is [too heavy](enemies.md#bruiser) brings the lift down on top of you instead. An interruption also stops the [hold whoosh](../music/effects.md#holds-swings-and-slams). If a fighter runs out of stamina during a protected reaction, the fall can wait for that reaction to finish.

## Reactions without contact

Some actions alert everyone who can respond. A [standing jump](player.md#moving) can make a thug flinch, then resume what he was doing. A low grab, spinning kick, jumping kick, two-handed punch or headbutt can send a dribbler or Bruiser into retreat before the blow even connects. A [bomb blast](objects.md#heart-or-bomb) can knock the player down without a direct hit from the bomb.
