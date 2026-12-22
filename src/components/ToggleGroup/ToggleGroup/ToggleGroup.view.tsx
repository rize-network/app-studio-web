import React, { useCallback, useId } from 'react';
import { View } from 'app-studio';
import { Toggle } from '../../Toggle/Toggle';
import { ToggleGroupViewProps } from './ToggleGroup.props';
import { ToggleShapes } from '../../Toggle/Toggle/Toggle.style';
import { MotionScope, MotionSharedLayout } from 'src/design-system/motion';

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
  // Prop 'shape' with default value 'rounded', determines the shape of the toggle buttons.
  shape = 'rounded',
  // Prop 'variant' with default value 'ghost' represents the visual style variant of the toggles.
  variant = 'ghost',
  views,
  disableMotion = false,
  ...props
}: ToggleGroupViewProps) => {
  const groupId = useId();
  const indicatorLayoutId = `toggle-group-indicator-${groupId}`;

  const handleToggle = useCallback(
    (id: string, isActive: boolean) => {
      const next = isActive
        ? [...activeToggles.filter((toggleId) => toggleId !== id), id]
        : activeToggles.filter((toggleId) => toggleId !== id);
      setActiveToggles(next);
      onToggleChange?.(next);
    },
    [activeToggles, onToggleChange, setActiveToggles]
  );
  const activeIds = items
    .filter((item) => activeToggles.includes(item.id))
    .map((item) => item.id);
  const singleActiveId = activeIds.length === 1 ? activeIds[0] : undefined;

  return (
    <MotionScope disableMotion={disableMotion}>
      <MotionSharedLayout
        duration="base"
        ease="spring"
        disableMotion={disableMotion}
        role="group"
        display="flex"
        flexDirection="row"
        gap={8}
        flexWrap="wrap"
        {...props}
        {...views?.container}
      >
        {items.map((item) => {
          const isActive = activeToggles.includes(item.id);
          const showSlidingIndicator =
            isActive && singleActiveId === item.id && variant !== 'link';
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
                  borderRadius={ToggleShapes[shape]}
                  backgroundColor="theme-primary-100"
                  borderWidth={1}
                  borderStyle="solid"
                  borderColor="theme-primary-280"
                  pointerEvents="none"
                  zIndex={0}
                />
              )}
              <Toggle
                data-toggle={item.id}
                shape={shape}
                variant={variant}
                isToggled={isActive}
                onToggle={(state) => handleToggle(item.id, state)}
                isDisabled={item.isDisabled}
                views={
                  showSlidingIndicator
                    ? {
                        ...(views?.toggle as Record<string, any> | undefined),
                        container: {
                          backgroundColor: 'transparent',
                          borderColor: 'transparent',
                          ...((
                            views?.toggle as
                              | { container?: Record<string, any> }
                              | undefined
                          )?.container ?? {}),
                        },
                      }
                    : views?.toggle
                }
                position="relative"
                zIndex={1}
              >
                {item.value}
              </Toggle>
            </View>
          );
        })}
      </MotionSharedLayout>
    </MotionScope>
  );
};
