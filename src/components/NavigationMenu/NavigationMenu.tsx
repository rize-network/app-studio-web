import React, { useId } from 'react';
import {
  NavigationMenuProps,
  NavigationMenuType,
} from './NavigationMenu/NavigationMenu.props';
import { useNavigationMenuState } from './NavigationMenu/NavigationMenu.state';
import {
  NavigationMenuProvider,
  NavigationMenuList,
  NavigationMenuItem,
  NavigationMenuTrigger,
  NavigationMenuContent,
  NavigationMenuView,
  NavigationMenuLink,
} from './NavigationMenu/NavigationMenu.view';
import { useMergedDesignSystemComponentProps } from 'src/design-system/theme';
import { MotionScope } from 'src/design-system/motion';
// This file defines the core `NavigationMenu` component, serving as the main entry point for the navigation system. It orchestrates state management using `useNavigationMenuState` to control active and expanded menu items, and provides these states and props via `NavigationMenuProvider`. The component offers flexible rendering, either by processing an `items` array to render a default `NavigationMenuView` or by rendering `children` for custom compositions. It also exposes sub-components like `List`, `Item`, and `Trigger` as static properties, facilitating a compound component pattern.
const NavigationMenuComponent: React.FC<NavigationMenuProps> = (props) => {
  const mergedProps = useMergedDesignSystemComponentProps('navigation', props);
  const {
    items,
    children,
    orientation = 'vertical',
    size = 'md',
    variant = 'default',
    defaultActiveItemId = null,
    defaultExpandedItemIds = [],
    onItemActivate,
    views,
    disableMotion = false,
    ...restProps
  } = mergedProps;
  const menuId = useId();
  const {
    activeItemId,
    setActiveItemId,
    expandedItemIds,
    toggleExpandedItem,
    isItemExpanded,
    triggerRefs,
  } = useNavigationMenuState(defaultActiveItemId, defaultExpandedItemIds);
  return (
    <MotionScope disableMotion={disableMotion}>
      <NavigationMenuProvider
        value={{
          activeItemId,
          setActiveItemId,
          expandedItemIds,
          toggleExpandedItem,
          isItemExpanded,
          orientation,
          size,
          variant,
          onItemActivate,
          triggerRefs,
          disableMotion,
          indicatorLayoutId: `nav-menu-indicator-${menuId}`,
        }}
      >
        {items ? (
          <NavigationMenuView
            items={items}
            orientation={orientation}
            size={size}
            variant={variant}
            views={views}
            {...restProps}
          />
        ) : (
          children
        )}
      </NavigationMenuProvider>
    </MotionScope>
  );
};
export const NavigationMenu = NavigationMenuComponent as NavigationMenuType;
NavigationMenu.List = NavigationMenuList;
NavigationMenu.Item = NavigationMenuItem;
NavigationMenu.Trigger = NavigationMenuTrigger;
NavigationMenu.Content = NavigationMenuContent;
NavigationMenu.Link = NavigationMenuLink;
