import React, { createContext, useCallback, useContext } from 'react';
import { View, Horizontal, Vertical, useTheme, ViewProps } from 'app-studio';
import {
  TabsViewProps,
  TabsListProps,
  TabsTriggerProps,
  TabsContentProps,
} from './Tabs.props';
import { TabsContextType, TabsStyles, TabsVariant } from './Tabs.type';
import { TabHeader } from './TabHeader';
import { getTabId } from './Tabs.state';
import {
  deepMerge,
  useDesignSystemComponentProps,
  mergeDesignSystemViews,
} from 'src/design-system/theme';
import { resolveTabStyles } from './Tabs.styles';

function getIds(scope: string, value: string | number) {
  const suffix = encodeURIComponent(value);
  return {
    trigger: `${scope}-tab-${suffix}`,
    panel: `${scope}-panel-${suffix}`,
  };
}

function handleListKeyDown(event: React.KeyboardEvent<HTMLElement>) {
  const list = event.currentTarget;
  const target = (event.target as HTMLElement).closest<HTMLElement>(
    '[role="tab"]'
  );
  if (
    event.defaultPrevented ||
    target !== event.target ||
    target.closest('[role="tablist"]') !== list
  )
    return;

  if (event.key === 'Enter' || event.key === ' ') {
    if (target.matches('button, a[href]')) return;
    event.preventDefault();
    if (target.getAttribute('aria-disabled') !== 'true') target.click();
    return;
  }

  const key = event.key;
  if (!['Home', 'End', 'ArrowLeft', 'ArrowRight'].includes(key)) return;
  const tabs = Array.from(
    list.querySelectorAll<HTMLElement>('[role="tab"]')
  ).filter(
    (tab) =>
      tab.closest('[role="tablist"]') === list &&
      !tab.matches(':disabled, [aria-disabled="true"]')
  );
  const focused = tabs.indexOf(target);
  if (focused === -1) return;

  const rtl =
    list.ownerDocument.defaultView?.getComputedStyle(list).direction === 'rtl';
  let next: number;
  switch (key) {
    case 'Home':
      next = 0;
      break;
    case 'End':
      next = tabs.length - 1;
      break;
    default: {
      const step = (key === 'ArrowRight') !== rtl ? 1 : -1;
      next = (focused + step + tabs.length) % tabs.length;
      break;
    }
  }

  event.preventDefault();
  tabs[next].focus();
  if (tabs[next].getAttribute('aria-selected') !== 'true') tabs[next].click();
}

const getTabsVariantStyles = (
  variant: TabsVariant,
  themeMode: string,
  standardPrecedence = false
): {
  header: ViewProps;
  tab: ViewProps;
  activeTab: ViewProps;
  text: ViewProps;
  activeText: ViewProps;
  content: ViewProps;
} => {
  const isDark = themeMode === 'dark';
  const transparent = standardPrecedence
    ? { backgroundColor: 'transparent' }
    : { style: { backgroundColor: 'transparent' } };

  if (variant === 'segmented') {
    return {
      header: {
        width: 'fit-content',
        alignSelf: 'flex-start',
        gap: 6,
        padding: 6,
        borderRadius: 16, // radius-xl
        backgroundColor: 'color-gray-100',
      },
      tab: {
        minHeight: 44,
        padding: '0 22px',
        borderRadius: 12, // radius-lg
        color: 'color-gray-600',
        borderWidth: 1,
        borderStyle: 'solid',
        borderColor: 'color-gray-100',
        ...transparent,
      },
      activeTab: {
        backgroundColor: 'color-white',
        color: 'color-gray-900',
        boxShadow: isDark
          ? '0 1px 3px rgba(0, 0, 0, 0.35)'
          : '0 1px 2px rgba(0, 0, 0, 0.06)',
      },
      text: {
        fontSize: 14,
        lineHeight: '20px',
        letterSpacing: '-0.01em',
      },
      activeText: {},
      content: {
        width: '100%',
      },
    };
  }

  if (variant === 'pill') {
    return {
      header: {
        width: '100%',
        flexWrap: 'wrap',
        gap: 12,
      },
      tab: {
        minHeight: 44,
        padding: '0 22px',
        borderRadius: '999px',
        backgroundColor: 'color-white',
        color: 'color-gray-600',
        borderWidth: 1,
        borderStyle: 'solid',
        borderColor: 'color-gray-200',
      },
      activeTab: {
        backgroundColor: 'theme-primary',
        color: 'color-white',
        borderColor: 'theme-primary',
      },
      text: {
        fontSize: 14,
        lineHeight: '20px',
        letterSpacing: '-0.01em',
        color: 'inherit',
      },
      activeText: {
        color: 'inherit',
      },
      content: {
        width: '100%',
      },
    };
  }

  return {
    header: {
      width: '100%',
      gap: 20,
      borderBottom: 'none',
    },
    tab: {
      minHeight: 44,
      padding: '0 4px',
      borderRadius: 0,
      color: 'color-gray-500',
      borderBottom: '3px solid',
      borderColor: 'color-white',
      ...transparent,
    },
    activeTab: {
      color: 'theme-primary',
      borderColor: 'theme-primary',
    },
    text: {
      fontSize: 14,
      lineHeight: '20px',
      letterSpacing: '-0.01em',
      color: 'inherit',
    },
    activeText: {
      color: 'inherit',
    },
    content: {
      width: '100%',
      paddingTop: 12,
    },
  };
};

/**
 * The presentation component for Tabs. Renders the UI based on props.
 */
export const TabsView: React.FC<TabsViewProps> = ({
  id,
  'aria-label': label,
  'aria-labelledby': labelledBy,
  tabs = [], // Default to empty array
  activeTab,
  handleTabClick,
  views: instanceViews = {},
  themeViews,
  renderTab,
  renderContent,
  variant = 'underline',
  iconPosition = 'left', // Default to left
  keepMounted = false,
}) => {
  const { themeMode } = useTheme();
  const variantStyles = getTabsVariantStyles(
    variant,
    themeMode,
    Boolean(themeViews)
  );
  const views = themeViews
    ? mergeDesignSystemViews<TabsStyles>(
        themeViews,
        { headerTabs: variantStyles.header, content: variantStyles.content },
        instanceViews
      )
    : instanceViews;

  // If there's no active tab (e.g., tabs array is empty), render nothing or a placeholder
  if (!activeTab) {
    // Optionally render a placeholder when no tabs are active/available
    // return <View {...views.container}><Text>No tabs available.</Text></View>;
    return null; // Or simply render nothing
  }
  const activeIndex = tabs.indexOf(activeTab);
  const activeIds = getIds(id, activeIndex);
  const keepPanelsMounted = keepMounted && !renderContent;

  return (
    // Use Vertical layout for overall structure (tabs header above content)
    <Vertical width="100%" height={'100%'} {...views.container}>
      {/* Horizontal layout for the tab headers/buttons */}
      <Horizontal
        alignItems="center"
        {...variantStyles.header}
        {...views.headerTabs}
        role="tablist"
        aria-label={label ?? views.headerTabs?.['aria-label']}
        aria-labelledby={labelledBy ?? views.headerTabs?.['aria-labelledby']}
        onKeyDown={(event: React.KeyboardEvent<HTMLElement>) => {
          views.headerTabs?.onKeyDown?.(event);
          handleListKeyDown(event);
        }}
      >
        {tabs.map((tab, index) => {
          const isActive = index === activeIndex;
          const ids = getIds(id, index);
          // Prepare the onClick handler for this specific tab
          const onClick = () => handleTabClick(tab);

          // Use the custom renderTab function if provided
          if (renderTab) {
            return renderTab(tab, isActive, onClick);
          }
          const style =
            themeViews &&
            resolveTabStyles(
              variantStyles,
              isActive,
              instanceViews,
              themeViews
            );

          // Default rendering for a tab using our custom TabHeader component
          return (
            <TabHeader
              key={getTabId(tab) ?? index}
              id={ids.trigger}
              controls={isActive || keepPanelsMounted ? ids.panel : undefined}
              tab={tab}
              isActive={isActive}
              onClick={onClick}
              iconPosition={iconPosition}
              tabStyles={
                style
                  ? style.tab
                  : {
                      ...variantStyles.tab,
                      ...views.tab,
                      ...(isActive ? variantStyles.activeTab : {}),
                      ...(isActive ? views.activeTab : {}),
                    }
              }
              textStyles={
                style
                  ? style.title
                  : {
                      ...variantStyles.text,
                      ...views.title,
                      ...(isActive ? variantStyles.activeText : {}),
                      ...(isActive ? views.activeText : {}),
                    }
              }
            />
          );
        })}
      </Horizontal>

      {/* Content area */}
      <View height="100%" {...variantStyles.content} {...views.content}>
        {/* Use the custom renderContent function if provided */}
        {keepPanelsMounted ? (
          tabs.map((tab, index) => {
            const ids = getIds(id, index);
            const isActive = index === activeIndex;
            return (
              <View
                key={getTabId(tab) ?? index}
                id={ids.panel}
                role="tabpanel"
                aria-labelledby={renderTab ? undefined : ids.trigger}
                display={isActive ? undefined : 'none'}
                tabIndex={isActive ? 0 : -1}
              >
                {tab.content}
              </View>
            );
          })
        ) : (
          <View
            id={activeIds.panel}
            role="tabpanel"
            aria-labelledby={renderTab ? undefined : activeIds.trigger}
            tabIndex={0}
          >
            {renderContent ? renderContent(activeTab) : activeTab.content}
          </View>
        )}
      </View>
    </Vertical>
  );
};

// Context for compound components
export const TabsContext = createContext<TabsContextType | null>(null);

// Hook to use the Tabs context
export const useTabsContext = () => {
  const context = useContext(TabsContext);
  if (!context) {
    throw new Error('useTabsContext must be used within a Tabs component');
  }
  return context;
};

// TabsList compound component
export const TabsList: React.FC<TabsListProps> = React.memo(
  ({ children, views, 'aria-label': label, 'aria-labelledby': labelledBy }) => {
    const { themeMode } = useTheme();
    const {
      variant = 'underline',
      views: rootViews,
      themeViews,
    } = useTabsContext();
    const variantStyles = getTabsVariantStyles(
      variant,
      themeMode,
      Boolean(themeViews)
    );
    const designSystemTabs = useDesignSystemComponentProps('tabs');
    const mergedViews = themeViews
      ? mergeDesignSystemViews(
          { container: themeViews.headerTabs },
          { container: variantStyles.header },
          { container: rootViews?.headerTabs },
          views
        )
      : deepMerge(
          {
            container: designSystemTabs.views?.headerTabs,
          },
          views
        );

    return (
      <Horizontal
        alignItems="center"
        {...variantStyles.header}
        {...mergedViews?.container}
        role="tablist"
        aria-label={label ?? mergedViews?.container?.['aria-label']}
        aria-labelledby={
          labelledBy ?? mergedViews?.container?.['aria-labelledby']
        }
        onKeyDown={(event: React.KeyboardEvent<HTMLElement>) => {
          mergedViews?.container?.onKeyDown?.(event);
          handleListKeyDown(event);
        }}
      >
        {children}
      </Horizontal>
    );
  }
);

// TabsTrigger compound component
export const TabsTrigger: React.FC<TabsTriggerProps> = React.memo(
  ({ value, children, disabled = false, views }) => {
    const { themeMode } = useTheme();
    const {
      id,
      activeValue,
      setActiveValue,
      variant = 'underline',
      views: rootViews,
      themeViews,
    } = useTabsContext();
    const isActive = activeValue === value;
    const ids = getIds(id, value);
    const variantStyles = getTabsVariantStyles(
      variant,
      themeMode,
      Boolean(themeViews)
    );
    const designSystemTabs = useDesignSystemComponentProps('tabs');
    const mergedViews = deepMerge(
      {
        trigger: designSystemTabs.views?.tab,
        activeState: designSystemTabs.views?.activeTab,
      },
      views
    );
    const hover = disabled
      ? {}
      : variant === 'underline'
      ? { color: 'theme-primary' }
      : { opacity: 0.9 };
    const standardStyles =
      themeViews &&
      resolveTabStyles(
        { ...variantStyles, tab: { ...variantStyles.tab, _hover: hover } },
        isActive,
        mergeDesignSystemViews(rootViews, {
          tab: views?.trigger,
          activeTab: views?.activeState,
        }),
        themeViews
      );

    const handleClick = useCallback(() => {
      if (!disabled) {
        setActiveValue(value);
      }
    }, [disabled, value, setActiveValue]);

    return (
      <View
        cursor={disabled ? 'not-allowed' : 'pointer'}
        opacity={disabled ? 0.6 : 1}
        display="flex"
        alignItems="center"
        justifyContent="center"
        transition="all 0.2s ease-in-out"
        onClick={handleClick}
        {...(standardStyles
          ? standardStyles.tab
          : {
              ...variantStyles.tab,
              ...(isActive ? variantStyles.activeTab : {}),
              _hover: hover,
              ...mergedViews?.trigger,
              ...(isActive ? mergedViews?.activeState : {}),
            })}
        id={ids.trigger}
        role="tab"
        aria-selected={isActive}
        aria-disabled={disabled || undefined}
        aria-controls={isActive ? ids.panel : undefined}
        tabIndex={!disabled && (isActive || activeValue === null) ? 0 : -1}
      >
        <View
          {...(standardStyles
            ? standardStyles.title
            : {
                ...variantStyles.text,
                ...(isActive ? variantStyles.activeText : {}),
              })}
        >
          {children}
        </View>
      </View>
    );
  }
);

// TabsContent compound component
export const TabsContent: React.FC<TabsContentProps> = React.memo(
  ({ value, children, views }) => {
    const { id, activeValue, views: rootViews, themeViews } = useTabsContext();

    if (activeValue !== value) {
      return null;
    }

    const ids = getIds(id, value);
    return (
      <View
        width="100%"
        padding="24px"
        {...(themeViews
          ? mergeDesignSystemViews(
              { content: themeViews.content },
              { content: rootViews?.content },
              views
            ).content
          : views?.content)}
        id={ids.panel}
        role="tabpanel"
        aria-labelledby={ids.trigger}
        tabIndex={0}
      >
        {children}
      </View>
    );
  }
);
