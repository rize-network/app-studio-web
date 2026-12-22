import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { View, ViewProps } from 'app-studio';
import { getPopoverMotion } from 'src/design-system/motion';
import { handleMenuKey } from 'src/design-system/menuKeyboard';

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

const GAP = 6;

interface SubmenuItem {
  id: string;
  items?: SubmenuItem[];
}
/** An open submenu keeps the ones that hold it open. */
export const holdsItem = (
  item: SubmenuItem,
  id: string | null | undefined
): boolean =>
  id != null &&
  (item.id === id ||
    Boolean(item.items?.some((child) => holdsItem(child, id))));

/** A submenu, beside its item: on the side that has room, or under it. */
export const Submenu: React.FC<
  ViewProps & {
    children: React.ReactNode;
    onClose: () => void;
    onBack: () => void;
  }
> = ({ children, onClose, onBack, ...props }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState<{
    side: 'left' | 'right' | 'bottom';
    top: number;
  }>({ side: 'right', top: -4 });
  useIsomorphicLayoutEffect(() => {
    const node = ref.current;
    const item = node?.parentElement?.getBoundingClientRect();
    if (!node || !item) return;
    const width = node.offsetWidth + GAP;
    const side =
      item.right + width <= window.innerWidth
        ? 'right'
        : item.left >= width
        ? 'left'
        : 'bottom';
    const under = item.top + node.offsetHeight + 8 - window.innerHeight;
    setPlace({ side, top: Math.min(-4, -under) });
  }, []);
  return (
    <View
      ref={ref}
      role="menu"
      tabIndex={-1}
      outline="none"
      data-side={place.side}
      cursor="default"
      position="absolute"
      zIndex={1}
      padding={4}
      borderRadius={8}
      boxShadow="0px 4px 16px rgba(0, 0, 0, 0.14)"
      enter={getPopoverMotion(place.side, 4).enter}
      onClick={(event: React.MouseEvent) => event.stopPropagation()}
      onKeyDown={(event: React.KeyboardEvent<HTMLElement>) =>
        handleMenuKey(event, { onClose, onBack })
      }
      style={
        place.side === 'bottom'
          ? { top: '100%', left: 0 }
          : {
              top: place.top,
              [place.side === 'right'
                ? 'left'
                : 'right']: `calc(100% + ${GAP}px)`,
            }
      }
      {...props}
    >
      {children}
    </View>
  );
};
