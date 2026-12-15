import React, { useCallback, useId } from 'react';
import { SharedLayout, View } from 'app-studio';
import { Toggle } from '../../Toggle/Toggle';
import { ToggleGroupViewProps } from './ToggleGroup.props';
import { ToggleShapes } from '../../Toggle/Toggle/Toggle.style';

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
}: ToggleGroupViewProps) => {
  const groupId = useId();
  const indicatorLayoutId = `toggle-group-indicator-${groupId}`;

  // handleToggle is a memoized callback that handles the toggle state changes.
  const handleToggle = useCallback(
    (id: string, isActive: boolean) => {
      setActiveToggles((prevActiveToggles) => {
        let newActiveToggles;
        if (isActive) {
          newActiveToggles = prevActiveToggles.includes(id)
            ? prevActiveToggles
            : [...prevActiveToggles, id];
        } else {
          newActiveToggles = prevActiveToggles.filter(
            (toggleId) => toggleId !== id
          );
        }
        onToggleChange?.(newActiveToggles);
        return newActiveToggles;
      });
    },
    [onToggleChange, setActiveToggles]
  );
  const activeIds = items
    .filter((item: any) => activeToggles.includes(item.id) || item.isActive)
    .map((item: any) => item.id);
  // Track the most recent selection. Other selected items keep their own
  // styling, so multi-select never loses a checked state during the slide.
  const currentId = activeToggles.at(-1) ?? activeIds.at(-1);

  return (
    <SharedLayout
      duration="base"
      ease="out"
      role="ToggleGroup"
      display="flex"
      flexDirection="row"
      gap={8}
      flexWrap="wrap"
      {...views?.container}
    >
      {items.map((item: any) => {
        const isActive = activeToggles.includes(item.id) || item.isActive;
        const showSlidingIndicator =
          isActive && currentId === item.id && variant !== 'link';
        return (
          <View key={item.id} position="relative" display="inline-flex">
            {showSlidingIndicator && (
              <View
                layoutId={indicatorLayoutId}
                enter="fade"
                aria-hidden="true"
                data-toggle-group-indicator=""
                position="absolute"
                top={0}
                right={0}
                bottom={0}
                left={0}
                borderRadius={ToggleShapes[shape]}
                backgroundColor="color-blue-50"
                borderWidth={1}
                borderStyle="solid"
                borderColor="color-blue-200"
                pointerEvents="none"
                zIndex={0}
              />
            )}
            <Toggle
              role={`toggle-${item.id}`}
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
    </SharedLayout>
  );
};
