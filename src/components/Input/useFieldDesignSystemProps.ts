import type { ViewProps } from 'app-studio';
import {
  mergeDesignSystemViews,
  useDesignSystemComponentLayers,
} from 'src/design-system/theme';

export function useFieldDesignSystemProps<
  T extends { views?: { container?: ViewProps } }
>(
  name: 'input' | 'select',
  props: T
): { props: T; themeContainer?: ViewProps } {
  const layers = useDesignSystemComponentLayers(name, props);
  if (!layers.themeViews) return { props: layers.props };

  const { container = {}, ...otherThemeViews } = layers.themeViews;
  return {
    props: {
      ...layers.props,
      views: mergeDesignSystemViews(
        otherThemeViews as Partial<NonNullable<T['views']>>,
        layers.props.views
      ),
    },
    themeContainer: container,
  };
}
