import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Portal } from '../../../Portal/Portal';
import {
  Presence,
  View,
  Horizontal,
  Vertical,
  useElementPosition,
} from 'app-studio';
import { ComboBoxItem, ComboBoxViewProps } from './ComboBox.props';
import { Text } from 'app-studio';
import TextField from '../../../Form/TextField/TextField/TextField.view';
import {
  SearchIcon,
  TickIcon,
  ChevronIcon,
  CloseIcon,
} from '../../../Icon/Icon';
import { FieldContent } from '../../../Input/FieldContent/FieldContent';
import {
  dropdownStyles,
  searchContainerStyles,
  optionStyles,
  emptyStateStyles,
  chipStyles,
  IconSizes,
} from './ComboBox.style';
import {
  getPopoverMotion,
  getPopoverTransformOrigin,
  useComponentMotion,
} from 'src/design-system/motion';

// Defines the functional component 'ComboBoxView' with destructured props.
const ComboBoxView: React.FC<ComboBoxViewProps> = ({
  placeholder,
  items,
  showTick = true,
  onSelect,
  searchEnabled = true,
  left,
  right,
  label,
  filteredItems,
  setSelectedItem,
  selectedItem,
  selectedItems,
  setSelectedItems,
  highlightedIndex,
  setHighlightedIndex,
  searchQuery,
  setSearchQuery,
  setFilteredItems,
  views,
  isDropdownVisible,
  setIsDropdownVisible,
  isMulti = false,
  searchPlaceholder,
  size = 'md',
  // Collects all further props not destructured explicitly.
  ...props
}) => {
  const { transition } = useComponentMotion();
  const generatedId = React.useId();
  const comboId = (props as { id?: string }).id ?? generatedId;
  const dropdownId = `${comboId}-dropdown`;
  const labelId = `${comboId}-label`;
  const { ref: triggerRef, relation } = useElementPosition({
    trackChanges: true,
    trackOnScroll: true,
    trackOnResize: true,
    throttleMs: 10,
  });

  const dropdownRef = useRef<HTMLDivElement>(null);
  const [isHovered, setIsHovered] = useState(false);

  const isTopPlacement = relation?.space?.vertical === 'top';
  const dropdownSide = isTopPlacement ? 'top' : 'bottom';
  const popoverMotion = useMemo(
    () => getPopoverMotion(dropdownSide, 5),
    [dropdownSide]
  );
  const dropdownOrigin = useMemo(
    () => getPopoverTransformOrigin(dropdownSide, 'center'),
    [dropdownSide]
  );

  // Get optimal positioning style based on available space
  const getDropdownStyle = () => {
    if (!triggerRef.current) return { transformOrigin: dropdownOrigin };

    const rect = triggerRef.current.getBoundingClientRect();
    const baseStyle: React.CSSProperties = {
      position: 'fixed',
      left: rect.left,
      width: rect.width,
      zIndex: 10000,
      transformOrigin: dropdownOrigin,
    };

    if (isTopPlacement) {
      return {
        ...baseStyle,
        bottom: window.innerHeight - rect.top + 6, // 6px gap
      };
    } else {
      return {
        ...baseStyle,
        top: rect.bottom + 6, // 6px gap
      };
    }
  };

  // Sets up an effect to handle clicking outside the dropdown to close it.
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const path = event.composedPath();
      const isOutside = !path.some(
        (element: any) => element?.id === dropdownId
      );
      if (
        isOutside &&
        triggerRef.current &&
        !triggerRef.current.contains(event.target as Node)
      ) {
        setIsDropdownVisible(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []); // triggerRef is stable

  // Defines 'handleSearch' to filter items based on the user's query.
  const handleSearch = (query: string) => {
    setSearchQuery(query);
    if (query === '') {
      setFilteredItems(items);
    } else {
      const filtered = items.filter((item) =>
        item.label.toLowerCase().includes(query.toLowerCase())
      );
      setFilteredItems(filtered);
    }
    setHighlightedIndex(0);
  };
  // Defines 'handleSelect' to handle item selection and close the dropdown.
  const handleSelect = (item: ComboBoxItem) => {
    if (isMulti) {
      // In multi-select mode, toggle item in the selectedItems array
      const isAlreadySelected = selectedItems.some(
        (selected) => selected.value === item.value
      );
      let newSelectedItems: ComboBoxItem[];
      if (isAlreadySelected) {
        newSelectedItems = selectedItems.filter(
          (selected) => selected.value !== item.value
        );
      } else {
        newSelectedItems = [...selectedItems, item];
      }
      setSelectedItems(newSelectedItems);
      onSelect?.(newSelectedItems);
      // Don't close dropdown in multi-select mode
    } else {
      setSelectedItem(item);
      onSelect?.(item);
      setIsDropdownVisible(false);
    }
  };

  // Removes an item from multi-select
  const handleRemoveItem = (
    event: React.MouseEvent,
    itemToRemove: ComboBoxItem
  ) => {
    event.stopPropagation();
    const newSelectedItems = selectedItems.filter(
      (item) => item.value !== itemToRemove.value
    );
    setSelectedItems(newSelectedItems);
    onSelect?.(newSelectedItems);
  };

  // Check if an item is selected (for multi-select highlighting)
  const isItemSelected = (item: ComboBoxItem) => {
    if (isMulti) {
      return selectedItems.some((selected) => selected.value === item.value);
    }
    return item.value === selectedItem.value;
  };
  // Starts the JSX returned by the component representing the combobox.
  return (
    <Horizontal
      flexWrap="nowrap"
      gap={15}
      alignItems="center"
      width="100%"
      {...props}
    >
      {label && (
        <Text id={labelId} views={views?.label}>
          {label}
        </Text>
      )}
      <View position="relative" width="100%">
        {/* The combobox role belongs on the focusable trigger, not the layout
            row — and a click-only div is unreachable by keyboard without
            tabIndex + key handling. */}
        <div
          ref={triggerRef as React.RefObject<HTMLDivElement>}
          role="combobox"
          tabIndex={0}
          aria-expanded={isDropdownVisible}
          aria-haspopup="listbox"
          aria-controls={isDropdownVisible ? dropdownId : undefined}
          aria-labelledby={label ? labelId : undefined}
          onClick={() => setIsDropdownVisible(!isDropdownVisible)}
          onKeyDown={(event) => {
            if (
              event.key === 'Enter' ||
              event.key === ' ' ||
              event.key === 'ArrowDown'
            ) {
              event.preventDefault();
              setIsDropdownVisible(true);
            } else if (event.key === 'Escape') {
              setIsDropdownVisible(false);
            }
          }}
          style={{ width: '100%' }}
        >
          <FieldContent
            size={size}
            isHovered={isHovered}
            isFocused={isDropdownVisible}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            cursor="pointer"
            views={{ container: views?.container as any }}
          >
            <Horizontal
              gap={10}
              alignItems="center"
              // Takes the space that is left rather than claiming 100% of the
              // shell: at `width: 100%` this row consumed the whole content box
              // and pushed the chevron outside the field's border entirely.
              // `minWidth: 0` lets it shrink past its own content so the label
              // truncates instead of shoving the icons out.
              flex={1}
              minWidth={0}
              flexWrap={isMulti ? 'wrap' : 'nowrap'}
              {...views?.labelContainer}
            >
              {left}
              {isMulti ? (
                // Multi-select: show chips or placeholder
                selectedItems.length > 0 ? (
                  <Horizontal gap={6} flexWrap="wrap" alignItems="center">
                    {selectedItems.map((item) => (
                      <Horizontal
                        key={item.value}
                        {...chipStyles}
                        _hover={{ backgroundColor: 'color-gray-200' }}
                      >
                        {item.icon && <View flexShrink={0}>{item.icon}</View>}
                        <Text size="sm" color="color-gray-700" weight="medium">
                          {item.label}
                        </Text>
                        <CloseIcon
                          widthHeight={12}
                          color="color-gray-500"
                          cursor="pointer"
                          onClick={(e: React.MouseEvent) =>
                            handleRemoveItem(e, item)
                          }
                        />
                      </Horizontal>
                    ))}
                  </Horizontal>
                ) : (
                  <Text
                    weight="medium"
                    flexGrow={1}
                    color="color-gray-500"
                    style={{
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                    {...views?.label}
                  >
                    {placeholder}
                  </Text>
                )
              ) : (
                // Single select: show selected item
                <>
                  {selectedItem.icon && selectedItem.label !== placeholder && (
                    <View>{selectedItem.icon}</View>
                  )}
                  <Text
                    weight="medium"
                    flexGrow={1}
                    color={
                      selectedItem.label === placeholder
                        ? 'color-gray-500'
                        : 'color-gray-800'
                    }
                    style={{
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                    {...views?.label}
                  >
                    {selectedItem.label}
                  </Text>
                </>
              )}
            </Horizontal>
            {/* Icons keep their intrinsic width; only the label row shrinks. */}
            <Horizontal gap={8} alignItems="center" flexShrink={0}>
              {right}
              <View
                display="flex"
                alignItems="center"
                justifyContent="center"
                rotate={isDropdownVisible ? 180 : 0}
                transition={transition('fast')}
              >
                <ChevronIcon
                  widthHeight={IconSizes[size]}
                  orientation="down"
                  color={
                    isDropdownVisible ? 'color-gray-700' : 'color-gray-400'
                  }
                />
              </View>
            </Horizontal>
          </FieldContent>
        </div>
        <Portal>
          <Presence
            show={isDropdownVisible}
            enter={popoverMotion.enter}
            exit={popoverMotion.exit}
            unmountOnExit
          >
            <View
              ref={dropdownRef}
              id={dropdownId}
              role="listbox"
              aria-hidden={!isDropdownVisible || undefined}
              aria-labelledby={label ? labelId : undefined}
              data-state={isDropdownVisible ? 'open' : 'closed'}
              data-side={dropdownSide}
              {...dropdownStyles}
              style={getDropdownStyle()}
              {...views?.dropdown}
            >
              {searchEnabled && (
                <View {...searchContainerStyles}>
                  <TextField
                    id={`${comboId}-search`}
                    name={`${
                      (props as { name?: string }).name ?? comboId
                    }-search`}
                    width="100%"
                    type="search"
                    autoFocus
                    value={searchQuery}
                    onChange={(value) => handleSearch(value)}
                    hint={searchPlaceholder || placeholder || 'Search...'}
                    // TextField spreads rest props onto its <input>, so this
                    // names a field that otherwise only has a placeholder.
                    aria-label={searchPlaceholder || 'Search'}
                    isClearable={false}
                    left={
                      <SearchIcon widthHeight={14} color="color-gray-400" />
                    }
                    views={{
                      container: {
                        width: '100%',
                        padding: '0',
                        backgroundColor: 'transparent',
                        borderColor: 'color-gray-200',
                        ...views?.text,
                      },
                      field: {
                        fontSize: '13px',
                      },
                    }}
                  />
                </View>
              )}
              {filteredItems.length > 0 && (
                <View margin={0} padding="4px">
                  {filteredItems.map((item, index) => {
                    const isSelected = isItemSelected(item);
                    const isHighlighted = index === highlightedIndex;

                    return (
                      <Horizontal
                        role="option"
                        aria-selected={isSelected}
                        justifyContent="space-between"
                        alignItems="center"
                        key={item.value}
                        {...optionStyles}
                        backgroundColor={
                          isSelected && isHighlighted
                            ? 'color-blue-100'
                            : isSelected
                            ? 'color-blue-50'
                            : isHighlighted
                            ? 'color-gray-100'
                            : 'transparent'
                        }
                        onMouseEnter={() => setHighlightedIndex(index)}
                        onClick={() => handleSelect(item)}
                        {...views?.item}
                      >
                        <Horizontal gap={8} alignItems="center">
                          {item.icon && <View flexShrink={0}>{item.icon}</View>}
                          <Text
                            size="sm"
                            color={
                              isSelected ? 'theme-primary' : 'color-gray-800'
                            }
                            weight={isSelected ? 'medium' : 'normal'}
                          >
                            {item.label}
                          </Text>
                        </Horizontal>
                        {isSelected && showTick && (
                          <TickIcon widthHeight={16} color="theme-primary" />
                        )}
                      </Horizontal>
                    );
                  })}
                </View>
              )}
              {filteredItems.length === 0 && (
                <Vertical {...emptyStateStyles}>
                  <SearchIcon widthHeight={24} color="color-gray-300" />
                  <Text color="color-gray-500" size="sm" align="center">
                    No results found
                  </Text>
                  <Text color="color-gray-400" size="xs" align="center">
                    Try a different search term
                  </Text>
                </Vertical>
              )}
            </View>
          </Presence>
        </Portal>
      </View>
    </Horizontal>
  );
};
export default ComboBoxView;
