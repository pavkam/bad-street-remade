/**
 * The title menu's options, top to bottom. An option's number on screen and the key that picks it
 * are its place in this list, so the menu text, the menu and the keyboard read one list.
 */
export const MENU_OPTIONS_IN_ORDER = ['stage', 'players', 'controls', 'start'] as const;
export type MenuOptionName = (typeof MENU_OPTIONS_IN_ORDER)[number];

/** The key that picks a menu option: its number, counted from one. */
export function menuKey(option: MenuOptionName): string {
  return String(MENU_OPTIONS_IN_ORDER.indexOf(option) + 1);
}

/** Whether a key is one of the menu's option numbers. */
export function isMenuKey(key: string): boolean {
  return MENU_OPTIONS_IN_ORDER.some((option) => menuKey(option) === key);
}
