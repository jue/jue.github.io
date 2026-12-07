/** Wires up accessible dropdown menu state and keyboard navigation for header pickers. */
export function initMenu(pickerSelector: string, optionSelector: string) {
  const picker = document.querySelector<HTMLElement>(pickerSelector);
  const trigger = picker?.querySelector<HTMLButtonElement>('[aria-haspopup="menu"]');
  const menu = picker?.querySelector<HTMLElement>('[role="menu"]');
  const options = Array.from(picker?.querySelectorAll<HTMLElement>(optionSelector) ?? []);
  let open = false;

  function focusOption(index: number) {
    if (!options.length) return;
    const next = (index + options.length) % options.length;
    options.forEach((option, i) => { option.tabIndex = i === next ? 0 : -1; });
    options[next]?.focus();
  }

  function toggle(nextOpen: boolean) {
    open = nextOpen;
    trigger?.setAttribute('aria-expanded', String(nextOpen));
    menu?.setAttribute('aria-hidden', String(!nextOpen));
    if (menu) {
      menu.inert = !nextOpen;
      menu.dataset.open = String(nextOpen);
    }
    if (!nextOpen) options.forEach(option => { option.tabIndex = -1; });
  }

  document.addEventListener('pointerdown', event => {
    if (open && event.target instanceof Node && !picker?.contains(event.target)) toggle(false);
  });

  trigger?.addEventListener('click', () => {
    toggle(!open);
    if (open) focusOption(Math.max(0, options.findIndex(option => option.getAttribute('aria-checked') === 'true')));
  });

  trigger?.addEventListener('keydown', event => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    toggle(true);
    focusOption(event.key === 'ArrowUp' ? options.length - 1 : 0);
  });

  menu?.addEventListener('keydown', event => {
    const current = options.findIndex(option => option === document.activeElement);
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp' || event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      focusOption(event.key === 'Home' ? 0 : event.key === 'End' ? options.length - 1 : current + (event.key === 'ArrowDown' ? 1 : -1));
    } else if (event.key === ' ') {
      if (current !== -1) {
        event.preventDefault();
        options[current]?.click();
      }
    } else if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      toggle(false);
      trigger?.focus();
    } else if (event.key === 'Tab') {
      toggle(false);
    }
  });

  return { options, toggle, trigger };
}
