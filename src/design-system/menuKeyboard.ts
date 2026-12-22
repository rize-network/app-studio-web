import { useEffect, useRef, type RefObject } from 'react';

const MENU = '[role="menu"], [role="menubar"]';
const CONTROL =
  'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])';

/** The items of one menu, without those of its submenus. */
export const menuItems = (menu: Element) =>
  Array.from(menu.querySelectorAll<HTMLElement>('[role^="menuitem"]')).filter(
    (item) =>
      item.parentElement?.closest(MENU) === menu &&
      item.getAttribute('aria-disabled') !== 'true'
  );

/** The button inside a trigger, or the trigger itself. */
export const menuControl = (trigger: HTMLElement | null) =>
  trigger?.querySelector<HTMLElement>(CONTROL) ?? trigger;

export const focusEdge = (menu: Element | null, last = false) => {
  if (menu)
    menuItems(menu)
      .at(last ? -1 : 0)
      ?.focus({ preventScroll: true });
};

/** Runs once React has shown what the key opened. */
const afterRender = (run: () => void) => {
  requestAnimationFrame(run);
};

export const focusSubmenu = (item: Element) =>
  afterRender(() => focusEdge(item.querySelector(MENU)));

interface MenuKeys {
  /** Tab leaves the menu. */
  onClose: () => void;
  /** Left arrow, in a submenu. */
  onBack?: () => void;
  /** Left and right arrows, in the menu of a bar. */
  onSibling?: (step: 1 | -1) => void;
}

/** Arrows, Home, End, Enter, Space, first letters: the keys of a menu. */
export function handleMenuKey(
  event: React.KeyboardEvent<HTMLElement>,
  { onClose, onBack, onSibling }: MenuKeys
) {
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey)
    return;
  const menu = event.currentTarget;
  const items = menuItems(menu);
  const active = menu.ownerDocument.activeElement;
  const at = items.findIndex((item) => item === active);
  const current = items[at] as HTMLElement | undefined;
  const go = (index: number) => {
    items.at(index % items.length)?.focus({ preventScroll: true });
  };
  switch (event.key) {
    case 'ArrowDown':
      go(at + 1);
      break;
    case 'ArrowUp':
      go(at < 0 ? -1 : at - 1);
      break;
    case 'Home':
      go(0);
      break;
    case 'End':
      go(-1);
      break;
    case 'Enter':
    case ' ':
      if (!current) return;
      current.click();
      if (current.hasAttribute('aria-haspopup')) focusSubmenu(current);
      break;
    case 'ArrowRight':
      if (current?.hasAttribute('aria-haspopup')) {
        current.click();
        focusSubmenu(current);
      } else if (onSibling) onSibling(1);
      else return;
      break;
    case 'ArrowLeft':
      if (onBack) onBack();
      else if (onSibling) onSibling(-1);
      else return;
      break;
    case 'Tab':
      // The focus returns to the trigger, and Tab goes on from there.
      onClose();
      return;
    default: {
      if (event.key.length !== 1) return;
      const letter = event.key.toLocaleLowerCase();
      const next = [...items.slice(at + 1), ...items.slice(0, at + 1)].find(
        (item) =>
          item.textContent?.trim().toLocaleLowerCase().startsWith(letter)
      );
      if (!next) return;
      next.focus({ preventScroll: true });
    }
  }
  event.preventDefault();
  event.stopPropagation();
}

const cameFromKeyboard = (element: Element | null) => {
  try {
    return Boolean(element?.matches(':focus-visible'));
  } catch {
    return false;
  }
};

/** A menu that is open from the start leaves the focus of the page alone. */
export function useOpenedLater(isOpen: boolean) {
  const later = useRef(!isOpen);
  useEffect(() => {
    if (!isOpen) later.current = true;
  }, [isOpen]);
  return later;
}

/**
 * Rendered inside a menu, so that it starts once `Presence` has put the menu in
 * the page. An open menu takes the focus: its first item when a key opened it,
 * itself after a click. It gives the focus back when it closes.
 */
export function MenuFocus({
  menu,
  isOpen,
  enabled,
  trigger,
}: {
  menu: RefObject<HTMLElement | null>;
  isOpen: boolean;
  /** From `useOpenedLater`. */
  enabled: RefObject<boolean>;
  trigger?: RefObject<HTMLElement | null>;
}) {
  useEffect(() => {
    const node = menu.current;
    if (!isOpen || !node || !enabled.current) return;
    const page = node.ownerDocument;
    const active = page.activeElement as HTMLElement | null;
    const opener = trigger ? menuControl(trigger.current) : active;
    if (cameFromKeyboard(active)) focusEdge(node);
    else node.focus({ preventScroll: true });
    return () => {
      const now = page.activeElement;
      if (now === page.body || node.contains(now))
        opener?.focus({ preventScroll: true });
    };
  }, [menu, isOpen, enabled, trigger]);
  return null;
}
