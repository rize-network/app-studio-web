import { useEffect, useState } from 'react';
import type { ToggleItem } from './ToggleGroup.type';

const activeIds = (items: ToggleItem[]) =>
  items.filter((item) => item.isActive).map((item) => item.id);

/**
 * Which items are on. `isActive` sets the first state, and sets it again each
 * time the parent changes it. In between, the group answers its own clicks.
 */
export const useToggleGroupState = (items: ToggleItem[] = []) => {
  const [activeToggles, setActiveToggles] = useState(() => activeIds(items));
  const given = JSON.stringify(activeIds(items));
  useEffect(() => setActiveToggles(JSON.parse(given)), [given]);
  return { activeToggles, setActiveToggles };
};
