import React, { createContext, useCallback, useContext } from 'react';
import {
  View,
  Horizontal,
  Vertical,
  Text,
  useTheme,
  ViewProps,
} from 'app-studio';
import {
  TabsViewProps,
  TabsListProps,
  TabsTriggerProps,
  TabsContentProps,
} from './Tabs.props';
import { TabsContextType, TabsStyles, TabsVariant } from './Tabs.type';
import { getTabId } from './Tabs.state';
import {
  deepMerge,
  useDesignSystemComponentProps,
  mergeDesignSystemViews,
} from 'src/design-system/theme';
import { resolveTabStyles } from './Tabs.styles';

const iconDirections = {
  left: 'row',
  right: 'row-reverse',
  top: 'column',
  bottom: 'column-reverse',
} as const;

function getTabColor(view?: ViewProps) {
  const inline = view?.style;
  return (
    (inline && typeof inline === 'object' && 'color' in inline
      ? inline.color
      : undefined) ?? view?.color
  );
}

const getTabsVariantStyles = (
  variant: TabsVariant,
  themeMode: string
): {
  header: ViewProps;
  tab: ViewProps;
  activeTab: ViewProps;
  text: ViewProps;
  activeText: ViewProps;
  content: ViewProps;
} => {
  const isDark = themeMode === 'dark';
  if (variant === 'segmented') {
    return {
      header: {
        alignSelf: 'flex-start',
        gap: 6,
        padding: 6,
        borderRadius: 16,
        backgroundColor: isDark ? 'color-gray-800' : 'color-gray-100',
      },
      tab: {
        minHeight: 44,
        paddingHorizontal: 22,
        borderRadius: 12,
        color: isDark ? 'color-gray-300' : 'color-gray-600',
        borderWidth: 1,
        borderStyle: 'solid',
        borderColor: isDark ? 'color-gray-800' : 'color-gray-100',
      },
      activeTab: {
        backgroundColor: isDark ? 'color-gray-700' : 'color-white',
        color: isDark ? 'color-white' : 'color-gray-900',
      },
      text: { fontSize: 14, lineHeight: 20 },
      activeText: {},
      content: { width: '100%' },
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
        paddingHorizontal: 22,
        borderRadius: 999,
        backgroundColor: isDark ? 'color-gray-900' : 'color-white',
        color: isDark ? 'color-gray-200' : 'color-gray-600',
        borderWidth: 1,
        borderStyle: 'solid',
        borderColor: isDark ? 'color-gray-700' : 'color-gray-200',
      },
      activeTab: {
        backgroundColor: 'theme-primary',
        color: 'color-white',
        borderColor: 'theme-primary',
      },
      text: { fontSize: 14, lineHeight: 20 },
      activeText: {},
      content: { width: '100%' },
    };
  }
  return {
    header: { width: '100%', gap: 20 },
    tab: {
      minHeight: 44,
      paddingHorizontal: 4,
      borderRadius: 0,
      color: isDark ? 'color-gray-400' : 'color-gray-500',
      borderBottomWidth: 3,
      borderBottomColor: isDark ? 'color-gray-900' : 'color-white',
    },
    activeTab: {
      color: 'theme-primary',
      borderBottomColor: 'theme-primary',
    },
    text: { fontSize: 14, lineHeight: 20 },
    activeText: {},
    content: { width: '100%', paddingTop: 12 },
  };
};

export const TabsView: React.FC<TabsViewProps> = ({
  'aria-label': label,
  'aria-labelledby': labelledBy,
  tabs = [],
  activeTab,
  handleTabClick,
  views: instanceViews = {},
  themeViews,
  renderTab,
  renderContent,
  variant = 'underline',
  iconPosition = 'left',
  keepMounted = false,
}) => {
  const { themeMode } = useTheme();
  const variantStyles = getTabsVariantStyles(variant, themeMode);
  const views = themeViews
    ? mergeDesignSystemViews<TabsStyles>(
        themeViews,
        { headerTabs: variantStyles.header, content: variantStyles.content },
        instanceViews
      )
    : instanceViews;
  if (!activeTab) return null;
  return (
    <Vertical width="100%" height={'100%'} {...views.container}>
      <Horizontal
        alignItems="center"
        {...variantStyles.header}
        {...views.headerTabs}
        accessibilityRole="tablist"
        accessibilityLabel={label ?? views.headerTabs?.accessibilityLabel}
        aria-labelledby={labelledBy ?? views.headerTabs?.['aria-labelledby']}
      >
        {tabs.map((tab, index) => {
          const isActive = tab === activeTab;
          const onPress = () => handleTabClick(tab);
          if (renderTab) {
            return renderTab(tab, isActive, onPress);
          }
          const style =
            themeViews &&
            resolveTabStyles(
              variantStyles,
              isActive,
              instanceViews,
              themeViews
            );
          return (
            <View
              key={getTabId(tab) ?? index}
              onPress={onPress}
              alignItems="center"
              justifyContent="center"
              flexDirection={iconDirections[iconPosition]}
              gap={iconPosition === 'top' || iconPosition === 'bottom' ? 4 : 8}
              {...(style
                ? style.tab
                : {
                    ...variantStyles.tab,
                    ...views.tab,
                    ...(isActive ? variantStyles.activeTab : {}),
                    ...(isActive ? views.activeTab : {}),
                  })}
              accessible
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
            >
              {tab.icon}
              <Text
                color={
                  style
                    ? getTabColor(style.tab)
                    : isActive
                    ? variantStyles.activeTab.color
                    : variantStyles.tab.color
                }
                {...(style
                  ? style.title
                  : {
                      ...variantStyles.text,
                      ...views.title,
                      ...(isActive ? variantStyles.activeText : {}),
                      ...(isActive ? views.activeText : {}),
                    })}
              >
                {tab.title ?? tab.label}
              </Text>
            </View>
          );
        })}
      </Horizontal>
      <View height="100%" {...variantStyles.content} {...views.content}>
        {renderContent
          ? renderContent(activeTab)
          : keepMounted
          ? tabs.map((tab, index) => (
              <View
                key={getTabId(tab) ?? index}
                display={tab === activeTab ? undefined : 'none'}
              >
                {tab.content}
              </View>
            ))
          : activeTab.content}
      </View>
    </Vertical>
  );
};

export const TabsContext = createContext<TabsContextType | null>(null);

export const useTabsContext = () => {
  const context = useContext(TabsContext);
  if (!context) {
    throw new Error('useTabsContext must be used within a Tabs component');
  }
  return context;
};

export const TabsList: React.FC<TabsListProps> = React.memo(
  ({ children, views, 'aria-label': label, 'aria-labelledby': labelledBy }) => {
    const { themeMode } = useTheme();
    const {
      variant = 'underline',
      views: rootViews,
      themeViews,
    } = useTabsContext();
    const variantStyles = getTabsVariantStyles(variant, themeMode);
    const designSystemTabs = useDesignSystemComponentProps('tabs');
    const mergedViews = themeViews
      ? mergeDesignSystemViews(
          { container: themeViews.headerTabs },
          { container: variantStyles.header },
          { container: rootViews?.headerTabs },
          views
        )
      : deepMerge({ container: designSystemTabs.views?.headerTabs }, views);
    return (
      <Horizontal
        alignItems="center"
        {...variantStyles.header}
        {...mergedViews?.container}
        accessibilityRole="tablist"
        accessibilityLabel={label ?? mergedViews?.container?.accessibilityLabel}
        aria-labelledby={
          labelledBy ?? mergedViews?.container?.['aria-labelledby']
        }
      >
        {children}
      </Horizontal>
    );
  }
);

export const TabsTrigger: React.FC<TabsTriggerProps> = React.memo(
  ({ value, children, disabled = false, views }) => {
    const { themeMode } = useTheme();
    const {
      activeValue,
      setActiveValue,
      variant = 'underline',
      views: rootViews,
      themeViews,
    } = useTabsContext();
    const isActive = activeValue === value;
    const variantStyles = getTabsVariantStyles(variant, themeMode);
    const designSystemTabs = useDesignSystemComponentProps('tabs');
    const mergedViews = deepMerge(
      {
        trigger: designSystemTabs.views?.tab,
        activeState: designSystemTabs.views?.activeTab,
      },
      views
    );
    const standardStyles =
      themeViews &&
      resolveTabStyles(
        variantStyles,
        isActive,
        mergeDesignSystemViews(rootViews, {
          tab: views?.trigger,
          activeTab: views?.activeState,
        }),
        themeViews
      );
    const handlePress = useCallback(() => {
      if (!disabled) setActiveValue(value);
    }, [disabled, value, setActiveValue]);
    return (
      <View
        opacity={disabled ? 0.6 : 1}
        alignItems="center"
        justifyContent="center"
        onPress={disabled ? undefined : handlePress}
        {...(standardStyles
          ? standardStyles.tab
          : {
              ...variantStyles.tab,
              ...(isActive ? variantStyles.activeTab : {}),
              ...mergedViews?.trigger,
              ...(isActive ? mergedViews?.activeState : {}),
            })}
        accessible
        accessibilityRole="tab"
        accessibilityState={{ selected: isActive, disabled }}
      >
        <View
          color={standardStyles ? getTabColor(standardStyles.tab) : undefined}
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

export const TabsContent: React.FC<TabsContentProps> = React.memo(
  ({ value, children, views }) => {
    const { activeValue, views: rootViews, themeViews } = useTabsContext();
    if (activeValue !== value) return null;
    return (
      <View
        width="100%"
        padding={24}
        {...(themeViews
          ? mergeDesignSystemViews(
              { content: themeViews.content },
              { content: rootViews?.content },
              views
            ).content
          : views?.content)}
      >
        {children}
      </View>
    );
  }
);
