/** A whole number in so many places: blanks before it, and only its last digits when it has more. */
export function numberText(value: number, places: number): string {
  return String(value % 10 ** places).padStart(places, ' ');
}
