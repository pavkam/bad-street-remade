/**
 * Actor artwork is drawn from a shared pool of 26 tile cells (cells 10 to 25 hold the large
 * enemy sprites). An actor holds one artwork variant for as long as it exists. Variants 0 to 7
 * lay their pictures out over fixed rectangles of that pool, so two actors can coexist only when
 * their rectangles do not overlap. Variants 8 and 9 are drawn directly and use no shared cells.
 */
export const ArtworkVariant = {
  /** Tall narrow sprite on the left half of the large-sprite area. Pairs with `TallRight`. */
  TallLeft: 0,
  TallRight: 1,
  /** Wide sprite across the upper rows; speech bubbles use it. */
  UpperBand: 2,
  LowerBand: 3,
  /** Ordinary enemy sprite on the lower left. Pairs with `LowerRight`. */
  LowerLeft: 4,
  LowerRight: 5,
  ThreeColumns: 6,
  /** Covers the whole large-sprite area; the motorcyclist uses it. */
  FullField: 7,
  /** The player's own sprite. At most one actor can hold it. */
  Player: 8,
  /**
   * Thrown or attached prop: bomb, extra-life heart, mafioso blade, granny purse, karate hands,
   * gorilla arm or banana, basketball and the invisible projectile. At most one actor can hold
   * it, so a bomb and a heart (or any two props) can never exist together.
   */
  Prop: 9,
} as const;
