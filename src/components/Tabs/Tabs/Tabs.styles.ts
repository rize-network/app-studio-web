import type { ViewProps } from 'app-studio';
import { mergeDesignSystemViews } from 'src/design-system/theme';
import type { TabsStyles } from './Tabs.type';

export function resolveTabStyles(
  recipe: {
    tab: ViewProps;
    activeTab: ViewProps;
    text: ViewProps;
    activeText: ViewProps;
  },
  active: boolean,
  views: TabsStyles,
  themeViews: TabsStyles
) {
  return mergeDesignSystemViews(
    { tab: themeViews.tab, title: themeViews.title },
    active
      ? { tab: themeViews.activeTab, title: themeViews.activeText }
      : undefined,
    { tab: recipe.tab, title: recipe.text },
    active ? { tab: recipe.activeTab, title: recipe.activeText } : undefined,
    { tab: views.tab, title: views.title },
    active ? { tab: views.activeTab, title: views.activeText } : undefined
  );
}
