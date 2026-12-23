# Streets and the route

[Gameplay](../index.md)

Each street gives you a panorama to cross, [attacks](../units/player.md#attacks-by-street) to use and a series of encounters. [Scrolling](scrolling.md) brings a landmark into view. The [encounter](encounters.md) decides who appears there and whether the view can move on. Finishing a stretch can earn a [checkpoint](checkpoints.md).

## Following the route

Your stage counter starts at the selected street and advances with every clear. It rolls over when the display fills. The streets keep the numbers they were made with, and four named streets come between them, so the stage on the panel and the street's number differ from the sixth stage on: Bank Row is Stage Six and the Ritz, Street Six, is Stage Seven. Street Nine comes before Street Eight. The Plaza is the last. Clear it and you have won: the panel shows your last time bonus, the wall says **YOU WON** and your score goes to the [high scores](../scoring.md#high-scores).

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

Jump to [One](#street-one), [Two](#street-two), [Three](#street-three), [Four](#street-four), [Five](#street-five), [Six](#street-six), [Seven](#street-seven), [Nine](#street-nine), [Eight](#street-eight), [Ten](#street-ten) or [the four new streets](#bank-row-the-strip-bingo-avenue-and-the-plaza).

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

Bank Row has its own scenery: the bank's steps, a broker's ticker, a revolving door, an armoured van, phone booths, an office lobby, a shoe-shine stand and a tower of glass, at early evening. So has the Strip: a club under a neon flamingo, a row of bars, a disco, an all-night diner, a tattoo parlour, a cab rank and a casino, at night on wet paving. And Bingo Avenue: the bingo hall, a wool shop, tea rooms, a chemist, a house with five cat flaps, an allotment fence, a mobility shop, a bandstand and a bus shelter, on a sunny afternoon. And the Plaza: the city's square at night, dressed for a celebration, with a floodlit arch, a grand hotel, a fountain with a boxer's statue, city hall, a grandstand, a row of statues and a winner's podium where the walk ends. Each of the four is built like the others: three stretches, a guard at the end of the first two, and a restart point behind each guard.

- **Bank Row** follows Street Five and is where the [Businessman](../units/businessman.md) first appears. A businessman and thugs lead past Shorty to a Black Belt guard; a thug from behind the van and a conference call of two businessmen lead to the first [Bruiser](../units/bruiser.md) of the game, who guards alone, on a street whose blows all work on him; Shorty and slow thugs lead to the last businessman. [Street script](../../../src/streets/bank-row.ts)
- **The Strip** follows Street Six and is where the [Pimp](../units/pimp.md) and his [girls](../units/street-girl.md) work. Two girls, then the pimp with a dribbler, lead to a gorilla guard; a girl, a patrolling gorilla, Granny and a second pimp lead to the bouncer, another gorilla; a dribbler and repeated thugs lead to the last pimp and girl. [Street script](../../../src/streets/the-strip.ts)
- **Bingo Avenue** follows Street Eight and is where the [Old man](../units/old-man.md) strolls and the [Cat lady](../units/cat-lady.md) chases her [Cat](../units/cat.md). Granny, the old man, a bulldog and Shorty lead to two thugs who hold the corner; the cat and its lady, two grannies, the old man again and a loose bulldog lead to a Bruiser; slow thugs lead to the last Shorty and bulldog. [Street script](../../../src/streets/bingo-avenue.ts)
- **The Plaza** follows Street Ten and ends the game: clearing it shows [the hero on the winner's podium](../../../assets/graphics/won.png) with the cup, the cat on his head and the street cheering. Thugs, a patrolling Black Belt, a Businessman leaving the hotel and a dribbler lead to a Bruiser guard; a Pimp on the hotel steps and a wave of bikers lead to a Black Belt guard; a Street girl, a dribbler and a second wave of bikers lead to the last Bruiser and Businessman. [Street script](../../../src/streets/the-plaza.ts)
