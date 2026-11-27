import { useState, useEffect } from 'react';
import { Tab } from './Tabs.type';

export const getTabId = (tab: Tab) => tab.value ?? tab.title;

/**
 * Custom hook to manage the state of the active tab.
 * @param propTabs - The array of tab objects provided as props.
 * @param defaultValue - The optional title of the tab to be initially active.
 * @returns An object containing the current activeTab and a function to update it.
 */
export const useTabsState = (
  propTabs: Tab[],
  defaultValue?: string | number,
  value?: string | number
) => {
  const initialTab =
    (defaultValue === undefined
      ? undefined
      : propTabs.find((tab) => getTabId(tab) === defaultValue)) ?? propTabs[0];
  const [selection, setSelection] = useState(() => ({
    defaultValue,
    id: initialTab && getTabId(initialTab),
  }));
  const activeTab =
    value !== undefined
      ? propTabs.find((tab) => getTabId(tab) === value)
      : (selection.defaultValue === defaultValue
          ? propTabs.find((tab) => getTabId(tab) === selection.id)
          : undefined) ?? initialTab;
  const activeId = activeTab && getTabId(activeTab);

  useEffect(() => {
    if (
      value === undefined &&
      (selection.id !== activeId || selection.defaultValue !== defaultValue)
    ) {
      setSelection({ defaultValue, id: activeId });
    }
  }, [activeId, defaultValue, selection, value]);

  const setActiveTab = (tab: Tab) => {
    if (value === undefined) {
      setSelection({ defaultValue, id: getTabId(tab) });
    }
  };

  return {
    activeTab,
    setActiveTab,
  };
};

/**
 * Custom hook to manage the state for compound component pattern.
 * @param defaultValue - The default value for the active tab (uncontrolled)
 * @param value - The current value for the active tab (controlled)
 * @param onValueChange - Callback when the active value changes
 * @returns An object containing the current activeValue and a function to update it.
 */
export const useTabsCompoundState = (
  defaultValue?: string | number,
  value?: string | number,
  onValueChange?: (value: string | number) => void
) => {
  const [internalValue, setInternalValue] = useState<string | number | null>(
    defaultValue ?? null
  );

  // Use controlled value if provided, otherwise use internal state
  const activeValue = value !== undefined ? value : internalValue;

  const setActiveValue = (newValue: string | number) => {
    // Only update internal state if not controlled
    if (value === undefined) {
      setInternalValue(newValue);
    }

    // Always call the callback
    if (onValueChange) {
      onValueChange(newValue);
    }
  };

  return {
    activeValue,
    setActiveValue,
  };
};
