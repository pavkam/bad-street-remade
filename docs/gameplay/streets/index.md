# Streets and the route

[Gameplay](../index.md)

Each street gives you a panorama to cross, [attacks](../units/player.md#attacks-by-street) to use and a series of encounters. [Scrolling](scrolling.md) brings a landmark into view. The [encounter](encounters.md) decides who appears there and whether the view can move on. Finishing a stretch can earn a [checkpoint](checkpoints.md).

## Following the route

Your stage counter starts at the selected street and advances with every clear. It rolls over when the display fills. The route takes a detour after Seven. On an uninterrupted run from the opening, the panel reads Stage Eight while you play Street Nine. Street Ten is the last. Clear it and you have won: the panel shows your last time bonus, the wall says **YOU WON** and your score goes to the [high scores](../scoring.md#high-scores).

```mermaid
flowchart TD
    Opening[One → Two → Three → Four → Five] --> Six
    Six --> Seven
    Seven --> Nine
    Nine --> Eight
    Eight --> Ten
    Ten -->|Cleared| Won[You won]
```

Jump to [One](#street-one), [Two](#street-two), [Three](#street-three), [Four](#street-four), [Five](#street-five), [Six](#street-six), [Seven](#street-seven), [Nine](#street-nine), [Eight](#street-eight) or [Ten](#street-ten).

## Street One

[Street One in full](street-one.md). Thugs approach, then Granny joins the patrols. Clear the thugs who entered from the right at the guard fight. After the checkpoint a patrol comes back from the left. The [bulldog](../units/enemies.md#bulldog) must go before the last slow thug enters. [Street script](../../../src/streets/street-one.ts)

## Street Two

[Street Two in full](street-two.md). Patrols give way to a rush and [Shorty](../units/enemies.md#shorty) with an escort. A gorilla holds the checkpoint. Crossing patrols, another visit from Shorty and a recurring rush lead to the last gorilla. [Street script](../../../src/streets/street-two.ts)

## Street Three

[Street Three in full](street-three.md). Rushes come from opposite sides. The guard fight waits specifically for the [thugs from the right](encounters.md#guard-fights). Bulldogs and escorts follow. A Black Belt guard holds the next checkpoint and another closes the street. [Street script](../../../src/streets/street-three.ts)

## Street Four

[Street Four in full](street-four.md). Gorillas, grannies and a bulldog lead to a Black Belt guard. Shorty follows before the checkpoint counts. Later a gorilla joins Bruiser, but [Bruiser controls the scroll](../units/enemies.md#bruiser). Knife attacks lead to the final Bruiser. [Street script](../../../src/streets/street-four.ts)

## Street Five

[Street Five in full](street-five.md). Bruiser and slow thugs lead to a knife fight. The next guard is a [dribbler](../units/enemies.md#dribbler). Shorty follows each guard fight. Restarting on the final stretch brings the gate forward. A motorcycle closes the street. [Street script](../../../src/streets/street-five.ts)

## Street Six

[Street Six in full](street-six.md). The camera stays free throughout the encounters. The checkpoint follows a thug wave. After the bulldog and Granny, thugs keep arriving while the [black belt](../units/enemies.md#black-belt) remains. [Street script](../../../src/streets/street-six.ts)

## Street Seven

[Street Seven in full](street-seven.md). Grannies enter from opposite sides. A [gorilla holds the view](scrolling.md#when-a-fight-stops-the-camera) and draws more thugs. After the checkpoint Shorty and Granny precede another wave and a mixed finish with a gorilla and Bruiser. [Street script](../../../src/streets/street-seven.ts)

## Street Nine

[Street Nine in full](street-nine.md). Gorillas give way to Black Belt patrols. Stragglers can stay when the gorilla fight begins. [Black Belt reinforcements](encounters.md#guard-fights) keep coming. Later the street waits for both the bruisers and the gorilla. A mixed wave closes the street. [Street script](../../../src/streets/street-nine.ts)

## Street Eight

[Street Eight in full](street-eight.md). A bulldog ambush and repeated knife attacks lead to a Black Belt guard with [Granny reinforcements](../units/enemies.md#granny). A later stop waits for the Black Belts to clear. The street ends with a succession of Black Belt patrols. [Street script](../../../src/streets/street-eight.ts)

## Street Ten

[Street Ten in full](street-ten.md). A dribbler and thugs lead to a [motorcycle guard](../units/enemies.md#biker) and Shorty. Riders keep coming before a dribbler holds the next fight. A final-stretch restart moves the gate forward. A mixed group gives way to successive riders. [Street script](../../../src/streets/street-ten.ts)

If you lose a life as the last rider leaves, the [clear delay](checkpoints.md#losing-a-life-at-the-gate) can affect where you enter Street Six.
