import React, { useCallback, useId } from 'react';
import { View, ViewProps, useTheme } from 'app-studio';
import ToggleView from '../../Toggle/Toggle/Toggle.view';
import { ToggleGroupViewProps } from './ToggleGroup.props';
import { ToggleShapes } from '../../Toggle/Toggle/Toggle.style';
import {
  MotionScope,
  MotionSharedLayout,
  readAppStudioExport,
} from 'src/design-system/motion';

const NOOP = () => {};

// ToggleGroupView component declaration with destructured properties from props.
export const ToggleGroupView = ({
  // Prop 'items' defines the list of toggle elements to be rendered.
  items,
  // Prop 'onToggleChange' is a callback function triggered when the toggle state changes.
  onToggleChange,
  // Prop 'activeToggles' holds the array of active toggle identifiers.
  activeToggles,
  // Prop 'setActiveToggles' is a function to update the active toggle states.
  setActiveToggles,
  // Prop 'shape' defaults to 'pill' for 'segmented' and 'rounded' otherwise.
  shape,
  // Prop 'variant' with default value 'ghost' represents the visual style variant of the toggles.
  variant = 'ghost',
  selectionMode,
  allowDeselect,
  views,
  disableMotion = false,
  ...props
}: ToggleGroupViewProps) => {
  const groupId = useId();
  const indicatorLayoutId = `toggle-group-indicator-${groupId}`;
  const isSegmented = variant === 'segmented';
  const effectiveShape = shape ?? (isSegmented ? 'pill' : 'rounded');
  const effectiveMode = selectionMode ?? (isSegmented ? 'single' : 'multiple');
  const effectiveAllowDeselect = allowDeselect ?? !isSegmented;

  const useThemeHook = readAppStudioExport(() => useTheme);
  const theme = typeof useThemeHook === 'function' ? useThemeHook() : undefined;
  const isDark = theme?.themeMode === 'dark';

  const handleToggle = useCallback(
    (id: string, isActive: boolean) => {
      let next: string[];
      if (effectiveMode === 'single') {
        if (isActive) {
          next = [id];
        } else if (effectiveAllowDeselect) {
          next = [];
        } else {
          return;
        }
      } else {
        next = isActive
          ? [...activeToggles.filter((toggleId) => toggleId !== id), id]
          : activeToggles.filter((toggleId) => toggleId !== id);
      }
      setActiveToggles(next);
      onToggleChange?.(next);
    },
    [
      activeToggles,
      effectiveAllowDeselect,
      effectiveMode,
      onToggleChange,
      setActiveToggles,
    ]
  );
  const activeIds = items
    .filter((item) => activeToggles.includes(item.id))
    .map((item) => item.id);
  const singleActiveId = activeIds.length === 1 ? activeIds[0] : undefined;

  const containerProps = isSegmented
    ? {
        'data-variant': 'segmented',
        display: 'inline-flex',
        flexDirection: 'row' as const,
        alignItems: 'center',
        gap: 2,
        padding: 3,
        borderRadius: ToggleShapes[effectiveShape],
        backgroundColor: isDark ? '#18181b' : '#f4f4f5',
        borderWidth: 1,
        borderStyle: 'solid' as const,
        borderColor: 'theme-border',
        flexWrap: 'wrap' as const,
      }
    : {
        display: 'flex',
        flexDirection: 'row' as const,
        gap: 8,
        flexWrap: 'wrap' as const,
      };

  const toggleVariant = isSegmented ? 'ghost' : variant;
  const rawToggleViews = views?.toggle as
    | { container?: ViewProps }
    | undefined;
  const userToggleContainer = rawToggleViews?.container;

  return (
    <MotionScope disableMotion={disableMotion}>
      <MotionSharedLayout
        duration="base"
        ease="spring"
        disableMotion={disableMotion}
        role="group"
        {...containerProps}
        {...props}
        {...views?.container}
      >
        {items.map((item) => {
          const isActive = activeToggles.includes(item.id);
          const showSlidingIndicator =
            isActive && singleActiveId === item.id && variant !== 'link';
          const segmentedButtonStyle: ViewProps | undefined = isSegmented
            ? {
                paddingVertical: 6,
                paddingHorizontal: 12,
                minHeight: 36,
                fontWeight: isActive ? 600 : 500,
                color: isActive ? 'theme-text' : 'theme-muted',
                borderWidth: 1,
                borderStyle: 'solid',
                borderColor: 'transparent',
                backgroundColor: 'transparent',
                _hover: item.isDisabled
                  ? undefined
                  : isActive
                  ? { backgroundColor: 'transparent' }
                  : { color: 'theme-text', backgroundColor: 'transparent' },
                _focusVisible: {
                  outline: '2px solid theme-primary',
                  outlineOffset: 2,
                },
              }
            : undefined;
          const toggleViews: { container?: ViewProps } | undefined = isSegmented
            ? {
                ...rawToggleViews,
                container: {
                  ...segmentedButtonStyle,
                  ...(userToggleContainer ?? {}),
                },
              }
            : showSlidingIndicator
            ? {
                ...rawToggleViews,
                container: {
                  backgroundColor: 'transparent',
                  borderColor: 'transparent',
                  ...(userToggleContainer ?? {}),
                },
              }
            : rawToggleViews;
          return (
            <View key={item.id} position="relative" display="inline-flex">
              {showSlidingIndicator && (
                <View
                  layoutId={indicatorLayoutId}
                  aria-hidden="true"
                  data-toggle-group-indicator=""
                  position="absolute"
                  top={0}
                  right={0}
                  bottom={0}
                  left={0}
                  borderRadius={ToggleShapes[effectiveShape]}
                  backgroundColor={
                    isSegmented
                      ? isDark
                        ? '#27272a'
                        : '#ffffff'
                      : 'theme-primary-100'
                  }
                  borderWidth={1}
                  borderStyle="solid"
                  borderColor={
                    isSegmented
                      ? isDark
                        ? 'rgba(255, 255, 255, 0.12)'
                        : 'rgba(15, 23, 42, 0.08)'
                      : 'theme-primary-280'
                  }
                  shadow={isSegmented ? 'sm' : undefined}
                  pointerEvents="none"
                  zIndex={0}
                />
              )}
              <ToggleView
                data-toggle={item.id}
                shape={effectiveShape}
                variant={toggleVariant}
                isHovered={false}
                setIsHovered={NOOP}
                isToggle={isActive}
                setIsToggled={NOOP}
                onToggle={(state) => handleToggle(item.id, state)}
                isDisabled={item.isDisabled}
                views={toggleViews}
                position="relative"
                zIndex={1}
              >
                {item.value}
              </ToggleView>
            </View>
          );
        })}
      </MotionSharedLayout>
    </MotionScope>
  );
};
