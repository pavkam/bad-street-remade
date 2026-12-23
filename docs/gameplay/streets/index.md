# Streets and the route

[Gameplay](../index.md)

Each street gives you a panorama to cross, [attacks](../units/player.md#attacks-by-street) to use and a series of encounters. [Scrolling](scrolling.md) brings a landmark into view. The [encounter](encounters.md) decides who appears there and whether the view can move on. Finishing a stretch can earn a [checkpoint](checkpoints.md).

## Following the route

There are fourteen streets. Your stage counter starts at the selected street and advances with every clear. Ten streets have a number and four have a name, so the stage on the panel and the street's number differ from the sixth stage on: Bank Row is Stage Six and the Ritz, Street Six, is Stage Seven. Street Nine comes before Street Eight. The Plaza is the last. Clear it and you have won: the panel shows your last time bonus, the wall says **YOU WON** and your score goes to the [high scores](../scoring.md#high-scores).

```mermaid
flowchart TD
    Opening[One → Two → Three → Four → Five] --> Bank[Bank Row]
    Bank --> Six
    Six --> Strip[The Strip]
    Strip --> Seven
    Seven --> Nine
    Nine --> Eight
    Eight --> Bingo[Bingo Avenue]
    Bingo --> Ten
    Ten --> Plaza[The Plaza]
    Plaza -->|Cleared| Won[You won]
```

Jump to [One](#street-one), [Two](#street-two), [Three](#street-three), [Four](#street-four), [Five](#street-five), [Bank Row](#bank-row), [Six](#street-six), [the Strip](#the-strip), [Seven](#street-seven), [Nine](#street-nine), [Eight](#street-eight), [Bingo Avenue](#bingo-avenue), [Ten](#street-ten) or [the Plaza](#the-plaza).

## Street One

[Street One in full](street-one.md). The pizza block. Thugs approach, then Granny joins them. A thug guards the newsstand and two more hold the barber shop, with a loose [bulldog](../units/bulldog.md) between them. On the last stretch a second bulldog must go before the last slow thug enters. [Street script](../../../src/streets/street-one.ts)

## Street Two

[Street Two in full](street-two.md). The park and the zoo. The [Old man](../units/old-man.md) is out for his stroll among the thugs, and [Shorty](../units/enemies.md#shorty) comes with an escort. Thugs guard the zoo gate and the first gorilla stands at the bent bars. A recurring rush leads to the last gorilla. [Street script](../../../src/streets/street-two.ts)

## Street Three

[Street Three in full](street-three.md). The laundromat block. Rushes come from opposite sides. The first guard fight waits specifically for the [thug from the right](encounters.md#guard-fights). Bulldogs and escorts follow. A Black Belt holds the next checkpoint, and another closes the street after Shorty has walked a bulldog past. [Street script](../../../src/streets/street-three.ts)

## Street Four

[Street Four in full](street-four.md). The docks. The [Cat lady](../units/cat-lady.md) chases her [Cat](../units/cat.md) past the fish market. A Black Belt guards the first checkpoint and Shorty follows before it counts. A gorilla with a thug at his side guards the second. A Black Belt finishes the street. [Street script](../../../src/streets/street-four.ts)

## Street Five

[Street Five in full](street-five.md). The basketball court. Slow thugs lead to a guard fight with two of them. The first [Dribbler](../units/enemies.md#dribbler) comes alone by the subway before another guards the court. Shorty follows each guard fight. A gorilla and a bulldog wait in the back lot, and a motorcycle closes the street. Restarting on the final stretch brings the gate forward. [Street script](../../../src/streets/street-five.ts)

## Street Six

[Street Six in full](street-six.md). The Ritz. Thugs hold the box office and a [Black Belt](../units/enemies.md#black-belt) the popcorn stand, with a [Businessman](../units/businessman.md) late for the film between them. At the end thugs keep arriving while the last Black Belt remains. [Street script](../../../src/streets/street-six.ts)

## Street Seven

[Street Seven in full](street-seven.md). The scrapyard. Grannies enter from opposite sides. A [gorilla holds the view](scrolling.md#when-a-fight-stops-the-camera) and draws more thugs. A Bruiser guards the office. A [Street girl](../units/street-girl.md) and her [Pimp](../units/pimp.md) have strayed in from the Strip, and a gorilla closes the street. [Street script](../../../src/streets/street-seven.ts)

## Street Nine

[Street Nine in full](street-nine.md). The fair. Gorillas give way to Black Belt patrols. Stragglers can stay when the gorilla fight begins, and [Black Belt reinforcements](encounters.md#guard-fights) keep coming. Later the street waits for both the Bruisers and the gorilla. The Old man visits the midway, and a mixed wave closes the street. [Street script](../../../src/streets/street-nine.ts)

## Street Eight

[Street Eight in full](street-eight.md). The noodle bars. A bulldog ambush and repeated thugs lead to a Black Belt guard with [Granny reinforcements](../units/enemies.md#granny). A later stop waits for two Black Belts to clear. After a Businessman at lunch the street ends with a succession of Black Belt patrols. [Street script](../../../src/streets/street-eight.ts)

## Street Ten

[Street Ten in full](street-ten.md). The boxing gym's street. A Dribbler and thugs lead to a [motorcycle guard](../units/enemies.md#biker) and Shorty. Riders keep coming before a Dribbler holds the next fight. A manager on the phone, Shorty and his promoter lead to more riders and a mixed finish. Restarting on the final stretch brings the gate forward. [Street script](../../../src/streets/street-ten.ts)

## How the route grows

A new opponent is met in ones before it guards a fight, and the old ones come back fewer at a time. Thug, Granny and bulldog on Street One; Shorty, the gorilla and the Old man on Two; the Black Belt on Three; the Cat and its lady on Four; the Dribbler and the biker on Five; the Businessman and the Bruiser on Bank Row; the Pimp and his girls on the Strip. From there the streets mix them. Every street stops twice for a fight that must be won before the walk goes on, and keeps a restart point behind each. The [blows](../units/player.md#attacks-by-street) rotate along the route as well.

## Bank Row, the Strip, Bingo Avenue and the Plaza

Four streets go by name instead of number. They are built like the others.

### Bank Row

[Bank Row in full](bank-row.md). The bank, the broker and the armoured van, between Street Five and Street Six. The first [Businessman](../units/businessman.md) of the game opens it. A Black Belt holds the first guard fight, and the first [Bruiser](../units/bruiser.md) of the game holds the second. Shorty and a last Businessman close the street. [Street script](../../../src/streets/bank-row.ts)

### The Strip

[The Strip in full](the-strip.md). Neon and night clubs, between Street Six and Street Seven. The [Pimp](../units/pimp.md) and his [girls](../units/street-girl.md) work here. A gorilla holds the first guard fight, and the bouncer, another gorilla, the second. A last Pimp and a last girl close the street. [Street script](../../../src/streets/the-strip.ts)

### Bingo Avenue

[Bingo Avenue in full](bingo-avenue.md). Bingo, wool and tea, between Street Eight and Street Ten. The [Old man](../units/old-man.md) takes his walk and the [Cat lady](../units/cat-lady.md) chases her [Cat](../units/cat.md). Two thugs hold the corner and a Bruiser the second guard fight. A last Shorty and a last bulldog close the street. [Street script](../../../src/streets/bingo-avenue.ts)

### The Plaza

[The Plaza in full](the-plaza.md). The city's square, dressed for a celebration, after Street Ten. A Bruiser and a Black Belt hold the guard fights, and two waves of [Bikers](../units/biker.md) ride through. A last Bruiser and a last Businessman stand between you and [the winner's podium](../../../assets/graphics/won.png). [Street script](../../../src/streets/the-plaza.ts)
