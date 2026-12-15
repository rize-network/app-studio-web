import React from 'react';
import { Element, Text, ViewProps } from 'app-studio';
import { Tab } from './Tabs.type';
import { useComponentMotion } from 'src/design-system/motion';

export interface TabHeaderProps {
  id: string;
  controls?: string;
  /** The tab data */
  tab: Tab;
  /** Whether this tab is currently active */
  isActive: boolean;
  /** Handler for when the tab is clicked */
  onClick: () => void;
  /** Position of the icon relative to the text */
  iconPosition?: 'left' | 'right' | 'top' | 'bottom';
  /** Custom styles for the tab header */
  tabStyles?: ViewProps;
  /** Custom styles for the tab text */
  textStyles?: ViewProps;
  /** Optional shared-layout active indicator node (rendered behind content). */
  indicator?: React.ReactNode;
  /** Disable transition motion for this header. */
  disableMotion?: boolean;
}

/**
 * TabHeader component renders a single tab in the tab navigation.
 * It's designed to be a lightweight alternative to using Button components.
 */
export const TabHeader: React.FC<TabHeaderProps> = React.memo(
  ({
    id,
    controls,
    tab,
    isActive,
    onClick,
    iconPosition = 'left',
    tabStyles,
    textStyles,
    indicator,
    disableMotion,
  }) => {
    const { transition } = useComponentMotion(disableMotion);

    // Determine the flex direction based on icon position
    const getFlexDirection = () => {
      switch (iconPosition) {
        case 'top':
          return 'column';
        case 'bottom':
          return 'column-reverse';
        case 'right':
          return 'row-reverse';
        case 'left':
        default:
          return 'row';
      }
    };

    // Determine the gap based on icon position
    const getGap = () => {
      return ['top', 'bottom'].includes(iconPosition) ? '4px' : '8px';
    };

    // Clone icon to apply active styles (e.g. bold stroke) if valid.
    // Use isValidElement's generic to give `tab.icon.props` a concrete shape
    // (React 19 types it as `unknown` by default).
    const iconElement =
      tab.icon && React.isValidElement<{ strokeWidth?: number }>(tab.icon)
        ? React.cloneElement(tab.icon, {
            strokeWidth: isActive ? 2.5 : 2,
          })
        : tab.icon;
    const label = tab.title ?? tab.label;

    return (
      <Element
        as="div"
        position="relative"
        display="flex"
        alignItems="center"
        justifyContent="center"
        cursor="pointer"
        transition={transition('fast')}
        {...tabStyles}
        flexDirection={getFlexDirection()}
        gap={getGap()}
        onClick={onClick}
        id={id}
        role="tab"
        aria-selected={isActive}
        aria-controls={controls}
        tabIndex={isActive ? 0 : -1}
        data-state={isActive ? 'active' : 'inactive'}
      >
        {indicator}

        {/* 
        Force icon remount when active state changes to ensure strokeWidth prop is applied 
        even if the Icon component doesn't handle prop updates correctly.
      */}
        {iconElement && (
          <Element
            key={isActive ? 'active-icon' : 'inactive-icon'}
            position="relative"
            zIndex={1}
          >
            {iconElement}
          </Element>
        )}

        {/* Grid wrapper to prevent layout shift when font weight changes */}
        <Element
          position="relative"
          zIndex={1}
          display="grid"
          alignItems="center"
          justifyContent="center"
        >
          {/* Invisible bold text to reserve space */}
          {(typeof label === 'string' || typeof label === 'number') && (
            <Text
              {...textStyles}
              fontWeight="600"
              visibility="hidden"
              gridColumn="1"
              gridRow="1"
              aria-hidden="true"
            >
              {label}
            </Text>
          )}
          {/* Visible text */}
          <Text
            {...textStyles}
            fontWeight={isActive ? '600' : '500'}
            transition={transition({
              duration: 'fast',
              ease: 'out',
              properties: ['color'],
            })}
            gridColumn="1"
            gridRow="1"
          >
            {label}
          </Text>
        </Element>
      </Element>
    );
  }
);
