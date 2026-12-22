import { useState, useEffect, useRef } from 'react';
// This file defines the `useDropdownMenuState` custom hook, which encapsulates the entire state management and interaction logic for a dropdown menu component, including its open/closed state, active submenu tracking, and event listeners for closing the dropdown on outside clicks, window resize, or 'Escape' key press.
export const useDropdownMenuState = (defaultOpen: boolean = false) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const triggerRef = useRef<HTMLElement>(null);
  const [activeSubmenuId, setActiveSubmenuId] = useState<string | null>(null);
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      // The trigger and the menu share a container.
      const root = triggerRef.current?.parentElement;
      const isOutside = !root || !event.composedPath().includes(root);
      if (isOutside && isOpen) {
        setIsOpen(false);
        setActiveSubmenuId(null);
      }
    };
    const handleResize = () => {
      if (isOpen) {
        setIsOpen(false);
        setActiveSubmenuId(null);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isOpen) {
        setIsOpen(false);
        setActiveSubmenuId(null);
      }
    };
    // `document`/`window` are web-only. On React Native (Hermes/Expo) `window`
    // AND `document` can be partially defined globals WITHOUT `addEventListener`,
    // so a `typeof … === 'undefined'` check is not enough — verify the method
    // itself exists before attaching listeners (and the cleanup that uses them).
    if (typeof document === 'undefined' || typeof window === 'undefined')
      return;
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('resize', handleResize);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);
  return {
    triggerRef,
    isOpen,
    setIsOpen,
    activeSubmenuId,
    setActiveSubmenuId,
  };
};
