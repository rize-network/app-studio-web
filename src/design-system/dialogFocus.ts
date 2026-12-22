import {
  createContext,
  useContext,
  useEffect,
  useId,
  useMemo,
  useState,
  type RefObject,
} from 'react';

interface DialogTitle {
  id: string;
  setShown: (shown: boolean) => void;
}
export const DialogTitleContext = createContext<DialogTitle | null>(null);

/** A dialog is named after its header, once there is one. */
export function useDialogName(fallback: string) {
  const id = useId();
  const [shown, setShown] = useState(false);
  const title = useMemo(() => ({ id, setShown }), [id]);
  return {
    title,
    nameProps: shown ? { 'aria-labelledby': id } : { 'aria-label': fallback },
  };
}
/** The id of the header that names the dialog around it. */
export function useDialogTitleId() {
  const title = useContext(DialogTitleContext);
  const setShown = title?.setShown;
  useEffect(() => {
    if (!setShown) return;
    setShown(true);
    return () => setShown(false);
  }, [setShown]);
  return title?.id;
}

/** What the Tab key reaches inside `node`. */
export function getFocusableElements(node: HTMLElement) {
  return Array.from(
    node.querySelectorAll<HTMLElement>(
      'a[href], button, input, select, textarea, [tabindex], [contenteditable=true]'
    )
  ).filter(
    (element) =>
      element.tabIndex >= 0 &&
      !element.matches(':disabled, input[type=hidden]') &&
      !element.closest('[hidden], [inert], [aria-hidden=true]') &&
      element.ownerDocument.defaultView?.getComputedStyle(element)
        .visibility !== 'hidden'
  );
}

/**
 * Rendered inside a dialog, so that it starts once `Presence` has put the
 * dialog in the page. An open dialog takes the focus, and gives it back to what
 * opened it.
 */
export function DialogFocus({
  dialog,
  isOpen,
}: {
  dialog: RefObject<HTMLElement | null>;
  isOpen: boolean;
}) {
  useEffect(() => {
    const node = dialog.current;
    if (!isOpen || !node) return;
    const opener = node.ownerDocument.activeElement as HTMLElement | null;
    // A field with `autoFocus` has already chosen.
    if (!node.contains(opener)) (getFocusableElements(node)[0] ?? node).focus();
    return () => {
      if (opener?.isConnected) opener.focus();
    };
  }, [dialog, isOpen]);
  return null;
}

/** Tab goes around inside the dialog that handles the event. */
export function keepTabInside(event: React.KeyboardEvent<HTMLElement>) {
  if (event.key !== 'Tab' || event.defaultPrevented) return;
  const node = event.currentTarget;
  const elements = getFocusableElements(node);
  const active = node.ownerDocument.activeElement;
  const atEdge =
    active === node ||
    active === (event.shiftKey ? elements[0] : elements.at(-1));
  if (!elements.length || atEdge) {
    event.preventDefault();
    (elements.at(event.shiftKey ? -1 : 0) ?? node).focus();
  }
}
