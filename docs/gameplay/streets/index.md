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

If you lose a life as the last rider leaves, the [clear delay](checkpoints.md#losing-a-life-at-the-gate) can affect where you enter the Plaza.

## How the route grows

A new opponent is met in ones before it guards a fight, and the old ones come back fewer at a time. Thug, Granny and bulldog on Street One; Shorty, the gorilla and the Old man on Two; the Black Belt on Three; the Cat and its lady on Four; the Dribbler and the biker on Five; the Businessman and the Bruiser on Bank Row; the Pimp and his girls on the Strip. From there the streets mix them. Every street stops twice for a fight that must be won before the walk goes on, and keeps a restart point behind each. The [blows](../units/player.md#attacks-by-street) rotate along the route as well.

## Bank Row, the Strip, Bingo Avenue and the Plaza

Bank Row has its own scenery: the bank's steps, a broker's ticker, a revolving door, an armoured van, phone booths, an office lobby, a shoe-shine stand and a tower of glass, at early evening. So has the Strip: a club under a neon flamingo, a row of bars, a disco, an all-night diner, a tattoo parlour, a cab rank and a casino, at night on wet paving. And Bingo Avenue: the bingo hall, a wool shop, tea rooms, a chemist, a house with five cat flaps, an allotment fence, a mobility shop, a bandstand and a bus shelter, on a sunny afternoon. And the Plaza: the city's square at night, dressed for a celebration, with a floodlit arch, a grand hotel, a fountain with a boxer's statue, city hall, a grandstand, a row of statues and a winner's podium where the walk ends. Each of the four is twice as long as the ten: three stretches, a guard at the end of the first two, and a restart point behind each guard.

The ten are lengthened in the same way, each with blocks painted for it. The page plays the [long streets](../../../src/streets/long-streets.ts); a street's classic definition stays as the record of the original walk. **Street One**, the pizza block, with a newsstand, a deli, a barber and an arcade between its houses, a guard at the newsstand and one at the barber's, and 320 seconds. [Street script](../../../src/streets/street-one-long.ts) **Street Two**, the park and the zoo, with chess tables and a duck pond before the zoo gate, a monkey house and an ice-cream van after it, the [Old man](../units/old-man.md) out for his stroll, a guard at the zoo gate, the gorilla at the bent bars, and 300 seconds. [Street script](../../../src/streets/street-two-long.ts) **Street Three**, the laundromat block, with a dry cleaner, an alley full of foam, a tailor and a stall of single socks, its two guards where they were in the walk, a Shorty walking a bulldog on the last stretch, and 300 seconds. [Street script](../../../src/streets/street-three-long.ts) **Street Four**, the docks, with a bait shop, a net loft, a crab shack, a customs shed and a ferry booth along the quay, the [Cat lady](../units/cat-lady.md) chasing her [Cat](../units/cat.md) past the fish market, a Black Belt guard and then a gorilla guard with a thug at his side, fewer gorillas than the walk had, a gorilla and a bulldog on the last stretch, a Black Belt to finish, and 300 seconds. [Street script](../../../src/streets/street-four-long.ts) **Street Five**, the basketball court, with a pawn shop, a subway entrance, a handball wall and a back lot with a bent hoop under the elevated line, its two guards where they were in the walk, the first Dribbler alone by the subway before one guards the court, a gorilla with a bulldog on the last stretch, no Bruiser yet, and 300 seconds. [Street script](../../../src/streets/street-five-long.ts) **Street Six**, the Ritz, with a sold-out box office, a popcorn stand and a stage door, two fights that stop the walk where the classic had none (thugs at the box office, a Black Belt at the popcorn stand), a [Businessman](../units/businessman.md) late for the film, and 240 seconds. [Street script](../../../src/streets/street-six-long.ts) **Street Seven**, the scrapyard, with a car crusher, a fence of hubcaps, the yard's office and a heap of exhausts, the gorilla guard where he was in the walk, the dog the fence warns of, a Bruiser guarding the office (the only one here), a [Street girl](../units/street-girl.md) and her [Pimp](../units/pimp.md) strayed in from the Strip, and 260 seconds. [Street script](../../../src/streets/street-seven-long.ts) **Street Eight**, the noodle bars, with a dumpling cart, a fortune teller, a tea house and a gong shop, its two Black Belt guards where they were in the walk, a bulldog loose and a [Businessman](../units/businessman.md) at lunch by the tea house, and 280 seconds. [Street script](../../../src/streets/street-eight-long.ts) **Street Nine**, the fair, with a strongman's bell, a candy floss stall, a ghost train, a duck shoot, the dodgems and a stall of fish bowls, its two guards where they were in the walk, a gorilla throwing bananas on the midway while the [Old man](../units/old-man.md) visits the fair, and 300 seconds. [Street script](../../../src/streets/street-nine-long.ts) **Street Ten**, the boxing gym's street, with a weigh-in room, a yard of punchbags, a trophy shop, an alley chalked for roadwork and a cut man's stall, its biker and dribbler guards where they were in the walk, a manager on the phone (a Businessman), a Shorty and his promoter (a Pimp) in the roadwork alley, and 300 seconds. [Street script](../../../src/streets/street-ten-long.ts)

- **Bank Row** follows Street Five and is where the [Businessman](../units/businessman.md) first appears. It is the first street of double length: three stretches, two restart points and five minutes on the clock. A businessman and thugs lead past Shorty to a Black Belt guard; a thug from behind the van and a conference call of two businessmen lead to the first [Bruiser](../units/bruiser.md) of the game, who guards alone, on a street whose blows all work on him; Shorty and slow thugs lead to the last businessman. [Street script](../../../src/streets/bank-row.ts)
- **The Strip** follows Street Six and is where the [Pimp](../units/pimp.md) and his [girls](../units/street-girl.md) work. It is of double length: three stretches, two restart points and five minutes. Two girls, then the pimp with a dribbler, lead to a gorilla guard; a girl, a patrolling gorilla, Granny and a second pimp lead to the bouncer, another gorilla; a dribbler and repeated thugs lead to the last pimp and girl. [Street script](../../../src/streets/the-strip.ts)
- **Bingo Avenue** follows Street Eight and is where the [Old man](../units/old-man.md) strolls and the [Cat lady](../units/cat-lady.md) chases her [Cat](../units/cat.md). It is of double length: three stretches, two restart points and five minutes. Granny, the old man, a bulldog and Shorty lead to two thugs who hold the corner; the cat and its lady, two grannies, the old man again and a loose bulldog lead to a Bruiser; slow thugs lead to the last Shorty and bulldog. [Street script](../../../src/streets/bingo-avenue.ts)
- **The Plaza** follows Street Ten and ends the game: clearing it shows [the hero on the winner's podium](../../../assets/graphics/won.png) with the cup, the cat on his head and the street cheering. It is of double length: three stretches, two restart points and a little over five minutes. Thugs, a patrolling Black Belt, a Businessman leaving the hotel and a dribbler lead to a Bruiser guard; a Pimp on the hotel steps and a wave of bikers lead to a Black Belt guard; a Street girl, a dribbler and a second wave of bikers lead to the last Bruiser and Businessman. [Street script](../../../src/streets/the-plaza.ts)
