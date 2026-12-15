import React, { createContext, useCallback, useContext } from 'react';
import { View, Vertical, useTheme, ViewProps } from 'app-studio';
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
import {
  MotionScope,
  MotionSharedLayout,
  OVERLAY_MOTION,
  useComponentMotion,
} from 'src/design-system/motion';
import { resolveTabStyles } from './Tabs.styles';

function getIds(scope: string, value: string | number) {
  const suffix = encodeURIComponent(value);
  return {
    trigger: `${scope}-tab-${suffix}`,
    panel: `${scope}-panel-${suffix}`,
  };
}

function isOpaqueBg(value: unknown): boolean {
  return (
    typeof value === 'string' &&
    value.trim() !== '' &&
    value.trim().toLowerCase() !== 'transparent'
  );
}

function renderSlidingIndicator(
  variant: TabsVariant,
  layoutId: string,
  themeMode: string
) {
  const isDark = themeMode === 'dark';

  if (variant === 'segmented') {
    return (
      <View
        layoutId={layoutId}
        aria-hidden="true"
        data-tabs-indicator="segmented"
        position="absolute"
        top={0}
        right={0}
        bottom={0}
        left={0}
        borderRadius={12}
        backgroundColor="color-white"
        boxShadow={
          isDark
            ? '0 1px 3px rgba(0, 0, 0, 0.35)'
            : '0 1px 2px rgba(0, 0, 0, 0.06)'
        }
        pointerEvents="none"
        zIndex={0}
      />
    );
  }

  if (variant === 'pill') {
    return (
      <View
        layoutId={layoutId}
        aria-hidden="true"
        data-tabs-indicator="pill"
        position="absolute"
        top={-1}
        right={-1}
        bottom={-1}
        left={-1}
        borderRadius="999px"
        backgroundColor="theme-primary"
        pointerEvents="none"
        zIndex={0}
      />
    );
  }

  return (
    <View
      layoutId={layoutId}
      aria-hidden="true"
      data-tabs-indicator="underline"
      position="absolute"
      left={0}
      right={0}
      bottom={-3}
      height={3}
      borderRadius={999}
      backgroundColor="theme-primary"
      pointerEvents="none"
      zIndex={0}
    />
  );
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
        borderColor: 'transparent',
        ...transparent,
      },
      activeTab: {
        color: 'color-gray-900',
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
      borderBottom: '3px solid transparent',
      ...transparent,
    },
    activeTab: {
      color: 'theme-primary',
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
  explicitViews,
  renderTab,
  renderContent,
  variant = 'underline',
  iconPosition = 'left', // Default to left
  keepMounted = false,
  disableMotion,
}) => {
  const { themeMode } = useTheme();
  const { reduced } = useComponentMotion(disableMotion);
  const variantStyles = getTabsVariantStyles(
    variant,
    themeMode,
    Boolean(themeViews)
  );
  const callerViews = explicitViews ?? instanceViews;
  const views = themeViews
    ? mergeDesignSystemViews<TabsStyles>(
        themeViews,
        { headerTabs: variantStyles.header, content: variantStyles.content },
        instanceViews
      )
    : instanceViews;

  // If there's no active tab (e.g., tabs array is empty), render nothing or a placeholder
  if (!activeTab) {
    return null;
  }
  const activeIndex = tabs.indexOf(activeTab);
  const activeIds = getIds(id, activeIndex);
  const keepPanelsMounted = keepMounted && !renderContent;
  const indicatorLayoutId = `tabs-indicator-${id}`;

  return (
    <MotionScope disableMotion={disableMotion}>
      {/* Use Vertical layout for overall structure (tabs header above content) */}
      <Vertical width="100%" height={'100%'} {...views.container}>
        {/* MotionSharedLayout tracks the sliding active indicator across tabs via untransformed FLIP */}
        <MotionSharedLayout
          duration="base"
          ease="spring"
          axis={variant === 'pill' ? 'both' : 'x'}
          disableMotion={disableMotion}
          display="flex"
          flexDirection="row"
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

            const resolvedTabStyles = style
              ? style.tab
              : {
                  ...variantStyles.tab,
                  ...views.tab,
                  ...(isActive ? variantStyles.activeTab : {}),
                  ...(isActive ? views.activeTab : {}),
                };

            const hasExplicitBgOverride = Boolean(
              variant !== 'underline' &&
                (isOpaqueBg(callerViews?.tab?.backgroundColor) ||
                  isOpaqueBg(callerViews?.activeTab?.backgroundColor) ||
                  isOpaqueBg(
                    (callerViews?.tab?.style as any)?.backgroundColor
                  ) ||
                  isOpaqueBg(
                    (callerViews?.activeTab?.style as any)?.backgroundColor
                  ))
            );
            const useSlidingIndicator = isActive && !hasExplicitBgOverride;

            // Keep variant border & contrast geometry immune to design-system
            // `activeTab.borderColor` / `activeText.color` leaks when our
            // SharedLayout sliding indicator owns the active surface:
            // - segmented: keep transparent 1px border (no blue border pop-in)
            // - underline: keep transparent 3px bottom border (no double 6px bar)
            // - pill: keep transparent border + crisp white label on theme-primary pill
            const indicatorSafeTabOverrides: ViewProps = useSlidingIndicator
              ? variant === 'segmented'
                ? {
                    borderColor:
                      callerViews?.activeTab?.borderColor ?? 'transparent',
                    color: callerViews?.activeTab?.color ?? 'color-gray-900',
                  }
                : variant === 'pill'
                ? {
                    backgroundColor: 'transparent',
                    borderColor:
                      callerViews?.activeTab?.borderColor ?? 'transparent',
                    color: callerViews?.activeTab?.color ?? 'color-white',
                  }
                : {
                    borderColor:
                      callerViews?.activeTab?.borderColor ?? 'transparent',
                    borderBottomColor:
                      callerViews?.activeTab?.borderBottomColor ??
                      'transparent',
                  }
              : {};

            const baseTextStyles = style
              ? style.title
              : {
                  ...variantStyles.text,
                  ...views.title,
                  ...(isActive ? variantStyles.activeText : {}),
                  ...(isActive ? views.activeText : {}),
                };
            const indicatorSafeTextStyles: ViewProps =
              useSlidingIndicator && variant === 'pill'
                ? {
                    ...baseTextStyles,
                    color:
                      callerViews?.activeText?.color ??
                      callerViews?.activeTab?.color ??
                      'color-white',
                  }
                : useSlidingIndicator && variant === 'segmented'
                ? {
                    ...baseTextStyles,
                    color:
                      callerViews?.activeText?.color ??
                      callerViews?.activeTab?.color ??
                      'color-gray-900',
                  }
                : baseTextStyles;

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
                disableMotion={disableMotion}
                indicator={
                  useSlidingIndicator
                    ? renderSlidingIndicator(
                        variant,
                        indicatorLayoutId,
                        themeMode
                      )
                    : undefined
                }
                tabStyles={{
                  ...resolvedTabStyles,
                  ...indicatorSafeTabOverrides,
                }}
                textStyles={indicatorSafeTextStyles}
              />
            );
          })}
        </MotionSharedLayout>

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
                  enter={
                    reduced || !isActive
                      ? undefined
                      : OVERLAY_MOTION.tabContentEnter
                  }
                >
                  {tab.content}
                </View>
              );
            })
          ) : (
            <View
              key={getTabId(activeTab) ?? activeIndex}
              id={activeIds.panel}
              role="tabpanel"
              aria-labelledby={renderTab ? undefined : activeIds.trigger}
              tabIndex={0}
              enter={reduced ? undefined : OVERLAY_MOTION.tabContentEnter}
            >
              {renderContent ? renderContent(activeTab) : activeTab.content}
            </View>
          )}
        </View>
      </Vertical>
    </MotionScope>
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
      activeValue: _activeValue,
      variant = 'underline',
      views: rootViews,
      themeViews,
      explicitViews,
      disableMotion,
    } = useTabsContext();
    const callerRootViews = explicitViews ?? rootViews;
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
      <MotionScope disableMotion={disableMotion}>
        <MotionSharedLayout
          duration="base"
          ease="spring"
          axis={variant === 'pill' ? 'both' : 'x'}
          disableMotion={disableMotion}
          display="flex"
          flexDirection="row"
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
        </MotionSharedLayout>
      </MotionScope>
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
      explicitViews,
      disableMotion,
    } = useTabsContext();
    const callerRootViews = explicitViews ?? rootViews;
    const { transition } = useComponentMotion(disableMotion);
    const isActive = activeValue === value;
    const ids = getIds(id, value);
    const indicatorLayoutId = `tabs-indicator-${id}`;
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

    const hasExplicitBgOverride = Boolean(
      variant !== 'underline' &&
        (isOpaqueBg(callerRootViews?.tab?.backgroundColor) ||
          isOpaqueBg(callerRootViews?.activeTab?.backgroundColor) ||
          isOpaqueBg(views?.trigger?.backgroundColor) ||
          isOpaqueBg(views?.activeState?.backgroundColor) ||
          isOpaqueBg((callerRootViews?.tab?.style as any)?.backgroundColor) ||
          isOpaqueBg(
            (callerRootViews?.activeTab?.style as any)?.backgroundColor
          ))
    );

    const useSlidingIndicator = isActive && !hasExplicitBgOverride;
    const indicatorSafeTabOverrides: ViewProps = useSlidingIndicator
      ? variant === 'segmented'
        ? {
            borderColor:
              views?.activeState?.borderColor ??
              callerRootViews?.activeTab?.borderColor ??
              'transparent',
            color:
              views?.activeState?.color ??
              callerRootViews?.activeTab?.color ??
              'color-gray-900',
          }
        : variant === 'pill'
        ? {
            backgroundColor: 'transparent',
            borderColor:
              views?.activeState?.borderColor ??
              callerRootViews?.activeTab?.borderColor ??
              'transparent',
            color:
              views?.activeState?.color ??
              callerRootViews?.activeTab?.color ??
              'color-white',
          }
        : {
            borderColor:
              views?.activeState?.borderColor ??
              callerRootViews?.activeTab?.borderColor ??
              'transparent',
            borderBottomColor:
              views?.activeState?.borderBottomColor ??
              callerRootViews?.activeTab?.borderBottomColor ??
              'transparent',
          }
      : {};

    const triggerTextStyles: ViewProps = standardStyles
      ? standardStyles.title
      : {
          ...variantStyles.text,
          ...(isActive ? variantStyles.activeText : {}),
        };
    const resolvedTriggerTextStyles: ViewProps =
      useSlidingIndicator && variant === 'pill'
        ? {
            ...triggerTextStyles,
            color:
              views?.activeState?.color ??
              callerRootViews?.activeText?.color ??
              callerRootViews?.activeTab?.color ??
              'color-white',
          }
        : useSlidingIndicator && variant === 'segmented'
        ? {
            ...triggerTextStyles,
            color:
              views?.activeState?.color ??
              callerRootViews?.activeText?.color ??
              callerRootViews?.activeTab?.color ??
              'color-gray-900',
          }
        : triggerTextStyles;

    const handleClick = useCallback(() => {
      if (!disabled) {
        setActiveValue(value);
      }
    }, [disabled, value, setActiveValue]);

    const isPrimitiveLabel =
      typeof children === 'string' || typeof children === 'number';

    return (
      <View
        position="relative"
        cursor={disabled ? 'not-allowed' : 'pointer'}
        opacity={disabled ? 0.6 : 1}
        display="flex"
        alignItems="center"
        justifyContent="center"
        transition={transition('fast')}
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
        {...indicatorSafeTabOverrides}
        id={ids.trigger}
        role="tab"
        data-state={isActive ? 'active' : 'inactive'}
        aria-selected={isActive}
        aria-disabled={disabled || undefined}
        aria-controls={isActive ? ids.panel : undefined}
        tabIndex={!disabled && (isActive || activeValue === null) ? 0 : -1}
      >
        {useSlidingIndicator &&
          renderSlidingIndicator(variant, indicatorLayoutId, themeMode)}
        <View
          position="relative"
          zIndex={1}
          display={isPrimitiveLabel ? 'grid' : 'flex'}
          alignItems="center"
          justifyContent="center"
          {...resolvedTriggerTextStyles}
        >
          {isPrimitiveLabel && (
            <View
              as="span"
              aria-hidden="true"
              fontWeight="600"
              visibility="hidden"
              style={{ gridArea: '1 / 1' }}
            >
              {children}
            </View>
          )}
          <View
            as="span"
            fontWeight={isActive ? '600' : '500'}
            transition={
              transition({
                duration: 'fast',
                ease: 'out',
                properties: ['color'],
              })
            }
            style={isPrimitiveLabel ? { gridArea: '1 / 1' } : undefined}
          >
            {children}
          </View>
        </View>
      </View>
    );
  }
);

// TabsContent compound component
export const TabsContent: React.FC<TabsContentProps> = React.memo(
  ({ value, children, views }) => {
    const {
      id,
      activeValue,
      views: rootViews,
      themeViews,
      disableMotion,
    } = useTabsContext();
    const { reduced } = useComponentMotion(disableMotion);

    if (activeValue !== value) {
      return null;
    }

    const ids = getIds(id, value);
    return (
      <View
        key={value}
        width="100%"
        padding="24px"
        enter={reduced ? undefined : OVERLAY_MOTION.tabContentEnter}
        {...(themeViews
          ? mergeDesignSystemViews(
              { content: themeViews.content },
              { content: rootViews?.content },
              views
            ).content
          : views?.content)}
        id={ids.panel}
        role="tabpanel"
        data-state="active"
        aria-labelledby={ids.trigger}
        tabIndex={0}
      >
        {children}
      </View>
    );
  }
);
