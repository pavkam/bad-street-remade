# Streets and the route

[Gameplay](../index.md)

Each street gives you a panorama to cross, [attacks](../units/player.md#attacks-by-street) to use and a series of encounters. [Scrolling](scrolling.md) brings a landmark into view. The [encounter](encounters.md) decides who appears there and whether the view can move on. Finishing a stretch can earn a [checkpoint](checkpoints.md).

## Following the route

Your stage counter starts at the selected street and advances with every clear. It rolls over when the display fills. The route takes a detour after Seven. On an uninterrupted run from the opening, the panel reads Stage Eight while you play Street Nine. After Ten you return to Six and repeat the later streets.

```mermaid
flowchart TD
    Opening[One → Two → Three → Four → Five] --> Six
    Six --> Seven
    Seven --> Nine
    Nine --> Eight
    Eight --> Ten
    Ten -->|Repeat the later streets| Six
```

Jump to [One](#street-one), [Two](#street-two), [Three](#street-three), [Four](#street-four), [Five](#street-five), [Six](#street-six), [Seven](#street-seven), [Nine](#street-nine), [Eight](#street-eight) or [Ten](#street-ten).

## Street One

Mafiosi approach, then Granny joins the patrols. Clear the mafiosi who entered from the right at the guard fight. After the checkpoint a patrol comes back from the left. The [bulldog](../units/enemies.md#bulldog) must go before the last slow mafioso enters. [Street script](../../../src/streets/street-one.ts)

## Street Two

Patrols give way to a rush and a [scalper](../units/enemies.md#ticket-scalper) with an escort. A gorilla holds the checkpoint. Crossing patrols, another scalper and a recurring rush lead to the last gorilla. [Street script](../../../src/streets/street-two.ts)

## Street Three

Rushes come from opposite sides. The guard fight waits specifically for the [mafiosi from the right](encounters.md#guard-fights). Bulldogs and escorts follow. A karate guard holds the next checkpoint and another closes the street. [Street script](../../../src/streets/street-three.ts)

## Street Four

Gorillas, grannies and a bulldog lead to a karate guard. The scalper follows before the checkpoint counts. Later a gorilla joins Fatty, but [Fatty controls the scroll](../units/enemies.md#fatty). Knife attacks lead to the final Fatty. [Street script](../../../src/streets/street-four.ts)

## Street Five

Fatty and slow mafiosi lead to a knife fight. The next guard is a [basket baller](../units/enemies.md#basket-baller). A scalper follows each guard fight. Restarting on the final stretch brings the gate forward. A motorcycle closes the street. [Street script](../../../src/streets/street-five.ts)

## Street Six

The camera stays free throughout the encounters. The checkpoint follows a mafioso wave. After the bulldog and Granny, mafiosi keep arriving while the [karate guy](../units/enemies.md#karate-guy) remains. [Street script](../../../src/streets/street-six.ts)

## Street Seven

Grannies enter from opposite sides. A [gorilla holds the view](scrolling.md#when-a-fight-stops-the-camera) and draws more mafiosi. After the checkpoint a scalper and Granny precede another wave and a mixed finish with a gorilla and Fatty. [Street script](../../../src/streets/street-seven.ts)

## Street Nine

Gorillas give way to karate patrols. Stragglers can stay when the gorilla fight begins. [Karate reinforcements](encounters.md#guard-fights) keep coming. Later the street waits for both the fatties and the gorilla. A mixed wave closes the street. [Street script](../../../src/streets/street-nine.ts)

## Street Eight

A bulldog ambush and repeated knife attacks lead to a karate guard with [Granny reinforcements](../units/enemies.md#granny). A later stop waits for the karate fighters to clear. The street ends with a succession of karate patrols. [Street script](../../../src/streets/street-eight.ts)

## Street Ten

A basket baller and mafiosi lead to a [motorcycle guard](../units/enemies.md#motorcyclist) and a scalper. Riders keep coming before a basket baller holds the next fight. A final-stretch restart moves the gate forward. A mixed group gives way to successive riders. [Street script](../../../src/streets/street-ten.ts)

If you lose a life as the last rider leaves, the [clear delay](checkpoints.md#losing-a-life-at-the-gate) can affect where you enter Street Six.
