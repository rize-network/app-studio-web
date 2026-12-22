import { useState, useEffect, useRef } from 'react';
// This file defines the `useMenubarState` custom hook, which encapsulates the entire state management and interaction logic for the Menubar component. It manages the active menu item and the currently open sub-menu, while also handling global events like outside clicks and escape key presses to close menus, providing a centralized and reusable state solution.
export const useMenubarState = (
  defaultActiveMenuId: string | null = null,
  defaultOpenMenuId: string | null = null
) => {
  const [activeMenuId, setActiveMenuId] = useState<string | null>(
    defaultActiveMenuId
  );
  const [openMenuId, setOpenMenuId] = useState<string | null>(
    defaultOpenMenuId
  );
  const triggerRefs = useRef<Record<string, HTMLElement | null>>({});
  const isMenuOpen = (menuId: string) => {
    return openMenuId === menuId;
  };
  const toggleMenu = (menuId: string) => {
    setOpenMenuId((prevOpenMenuId) => {
      return prevOpenMenuId === menuId ? null : menuId;
    });
  };
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const bar = Object.values(triggerRefs.current)
        .find(Boolean)
        ?.closest('[role="menubar"]');
      const isOutside = !event
        .composedPath()
        .some(
          (element) =>
            element instanceof Element &&
            bar?.contains(element) &&
            element.matches('[role="menu"], [data-menu]')
        );
      if (isOutside && openMenuId !== null) {
        setOpenMenuId(null);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && openMenuId !== null) {
        setOpenMenuId(null);
      }
    };
    // `document` is web-only; on React Native there is no global event target
    // to listen to, so skip attaching listeners (and creating a cleanup that
    // references them).
    // Hermes/Expo defines a partial `document` without `addEventListener`.
    if (typeof document === 'undefined') return;
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openMenuId]);
  return {
    triggerRefs,
    activeMenuId,
    setActiveMenuId,
    openMenuId,
    setOpenMenuId,
    isMenuOpen,
    toggleMenu,
  };
};
