/** A choice from a short list, drawn by the lab: a browser shows its own lists in its own style. */
export interface Dropdown {
  readonly element: HTMLElement;
  /** What is chosen. Setting it changes what the button says and nothing else. */
  value: string;
}

/** The room between a button and its list. */
const GAP = 4;

export function dropdown(
  name: string,
  choices: readonly (readonly [value: string, label: string])[],
  change: (value: string) => void,
  /** What the button says while nothing on the list is chosen. */
  none = '',
): Dropdown {
  const element = document.createElement('div');
  const button = document.createElement('button');
  const list = document.createElement('div');
  let chosen = '';

  const options = choices.map(([value, label]) => {
    const option = document.createElement('div');

    option.role = 'option';
    option.tabIndex = -1;
    option.textContent = label;
    option.addEventListener('click', () => {
      list.hidePopover();

      if (value !== chosen) {
        choose(value);
        change(value);
      }
    });

    return { value, label, option };
  });

  function choose(value: string): void {
    const label = options.find((each) => each.value === value)?.label ?? none;

    chosen = value;
    button.textContent = label;
    button.setAttribute('aria-label', `${name}: ${label}`);

    for (const each of options) {
      each.option.setAttribute('aria-selected', String(each.value === value));
    }
  }

  /** Under the button, or over it where there is no room below. */
  function place(): void {
    const { left, top, bottom, width } = button.getBoundingClientRect();

    list.style.minWidth = `${String(width)}px`;

    const below = bottom + GAP + list.offsetHeight <= innerHeight;
    const over = Math.max(0, top - GAP - list.offsetHeight);

    list.style.left = `${String(Math.max(0, Math.min(left, innerWidth - list.offsetWidth)))}px`;
    list.style.top = `${String(below ? bottom + GAP : over)}px`;
  }

  element.className = 'dropdown';
  button.type = 'button';
  button.popoverTargetElement = list;
  button.setAttribute('aria-haspopup', 'listbox');
  list.popover = 'auto';
  list.role = 'listbox';
  list.setAttribute('aria-label', name);
  list.append(...options.map(({ option }) => option));
  list.addEventListener('toggle', () => {
    const open = list.matches(':popover-open');

    list.classList.toggle('placed', open);

    if (open) {
      place();
      (options.find(({ value }) => value === chosen) ?? options[0])?.option.focus();
    }
  });
  button.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      list.showPopover();
    }
  });
  list.addEventListener('keydown', (event) => {
    const at = options.findIndex(({ option }) => option === document.activeElement);
    const last = options.length - 1;
    const next = new Map([
      ['ArrowDown', Math.min(last, at + 1)],
      ['ArrowUp', Math.max(0, at - 1)],
      ['Home', 0],
      ['End', last],
    ]).get(event.key);

    // While the list is open the keys are for the list: Escape shuts it and leaves the room open.
    event.stopPropagation();

    if (next !== undefined) {
      event.preventDefault();
      options[next]?.option.focus();
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      options[at]?.option.click();
    } else if (event.key === 'Tab') {
      list.hidePopover();
    }
  });
  window.addEventListener('resize', () => {
    list.hidePopover();
  });
  element.append(button, list);
  choose('');

  return {
    element,
    get value() {
      return chosen;
    },
    set value(value) {
      choose(value);
    },
  };
}

/** Fill the bar of a slider up to its handle. Call it whenever the value is set. */
export function fill(slider: HTMLInputElement): void {
  const [least, most] = [Number(slider.min), Number(slider.max)];
  const part = most > least ? (slider.valueAsNumber - least) / (most - least) : 0;

  slider.style.setProperty('--fill', String(part));
}
