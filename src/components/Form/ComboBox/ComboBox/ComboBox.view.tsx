import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Presence,
  View,
  Horizontal,
  Vertical,
  useElementPosition,
  useReducedMotion,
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
  name,
  value,
  defaultValue,
  selectProps,
  ariaLabel,
  emptyText,
  disabled,
  filteredItems,
  setSelectedItem,
  selectedItem: currentItem,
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
  const nativeRef = useRef<HTMLSelectElement>(null);
  const fallback =
    placeholder || !items.length
      ? { value: '', label: placeholder ?? '' }
      : items[0];
  const selectedItem =
    items.find((item) => item.value === (value ?? currentItem.value)) ??
    fallback;
  useEffect(() => {
    setFilteredItems(
      items.filter((item) =>
        item.label.toLowerCase().includes(searchQuery.toLowerCase())
      )
    );
    setHighlightedIndex(0);
  }, [items, searchQuery, setFilteredItems, setHighlightedIndex]);
  useEffect(() => {
    const form = nativeRef.current?.form;
    const reset = () =>
      setSelectedItem(
        items.find((item) => item.value === defaultValue) ?? fallback
      );
    form?.addEventListener('reset', reset);
    return () => form?.removeEventListener('reset', reset);
  }, [items, defaultValue, fallback, setSelectedItem]);

  const generatedId = React.useId();
  const comboId = (props as { id?: string }).id ?? generatedId;
  const dropdownId = `${comboId}-dropdown`;
  const labelId = `${comboId}-label`;
  const triggerRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [isHovered, setIsHovered] = useState(false);

  const popoverMotions = useMemo(
    () => ({
      top: getPopoverMotion('top', 5),
      bottom: getPopoverMotion('bottom', 5),
    }),
    []
  );

  // The trigger can move while a parent animates or loads content.
  // Track only the open portal, including mobile keyboard viewport changes.
  const [, reposition] = React.useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    if (!isDropdownVisible || typeof requestAnimationFrame === 'undefined')
      return;
    let previous = '';
    let frame: number;
    const track = () => {
      const rect = triggerRef.current?.getBoundingClientRect();
      if (!rect) return;
      const viewport = window.visualViewport;
      const next = [
        rect.left,
        rect.top,
        rect.width,
        rect.height,
        window.innerWidth,
        window.innerHeight,
        viewport?.height,
        viewport?.offsetTop,
      ].join(',');
      if (previous !== next) reposition();
      previous = next;
      frame = requestAnimationFrame(track);
    };
    frame = requestAnimationFrame(track);
    return () => cancelAnimationFrame(frame);
  }, [isDropdownVisible]);
  const getPopoverSide = () => {
    const style = getDropdownStyle();
    if ('bottom' in style) return 'top';
    if ('top' in style) return 'bottom';
    return relation?.space?.vertical === 'top' ? 'top' : 'bottom';
  };
  const getDropdownStyle = () => {
    if (!triggerRef.current) return {};

    const rect = triggerRef.current.getBoundingClientRect();
    const viewport = window.visualViewport;
    const top = rect.top - (viewport?.offsetTop ?? 0);
    const bottom = (viewport?.height ?? window.innerHeight) - top - rect.height;
    const baseStyle: React.CSSProperties = {
      fontFamily: window.getComputedStyle(triggerRef.current).fontFamily,
      boxSizing: 'border-box',
      position: 'fixed',
      left: Math.max(
        8,
        Math.min(rect.left, window.innerWidth - Math.max(200, rect.width) - 8)
      ),
      width: Math.min(window.innerWidth - 16, Math.max(200, rect.width)),
      maxHeight: Math.min(320, Math.max(0, top - 16, bottom - 16)),
      overflowY: 'auto',
      zIndex: 10000,
      transformOrigin: getPopoverTransformOrigin(
        top > bottom ? 'top' : 'bottom',
        'center'
      ),
    };

    const isTop = top > bottom;

    if (isTop) {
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
      setIsDropdownVisible(false);
      triggerRef.current?.focus();
      const native = nativeRef.current;
      if (native && native.value !== item.value) {
        native.value = item.value;
        native.dispatchEvent(new Event('input', { bubbles: true }));
        native.dispatchEvent(new Event('change', { bubbles: true }));
      }
      onSelect?.(item);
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
  useEffect(() => {
    if (!isDropdownVisible) setSearchQuery('');
  }, [isDropdownVisible, setSearchQuery]);

  const navigate = (event: React.KeyboardEvent) => {
    if (disabled || event.nativeEvent.isComposing) return;
    if (event.key === 'Tab') {
      setIsDropdownVisible(false);
      return;
    }
    if (!['ArrowDown', 'ArrowUp', 'Enter', 'Escape', ' '].includes(event.key))
      return;
    if (event.key === ' ' && event.target !== triggerRef.current) return;
    event.preventDefault();
    event.stopPropagation();
    if (event.key === 'Escape') {
      setIsDropdownVisible(false);
      triggerRef.current?.focus();
    } else if (!isDropdownVisible) {
      setIsDropdownVisible(true);
    } else if (event.key === 'Enter' || event.key === ' ') {
      if (filteredItems[highlightedIndex])
        handleSelect(filteredItems[highlightedIndex]);
    } else if (filteredItems.length) {
      const count = filteredItems.length;
      const next =
        (highlightedIndex + (event.key === 'ArrowDown' ? 1 : -1) + count) %
        count;
      setHighlightedIndex(next);
      dropdownRef.current
        ?.querySelectorAll('[role=option]')
        [next]?.scrollIntoView?.({ block: 'nearest' });
    }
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
      {!isMulti && (name || selectProps) && (
        <select
          {...selectProps}
          hidden
          tabIndex={-1}
          aria-hidden="true"
          ref={nativeRef}
          name={name}
          disabled={disabled}
          value={selectedItem.value}
          onInput={(event) => {
            const item = items.find(
              (option) => option.value === event.currentTarget.value
            );
            if (item) setSelectedItem(item);
            selectProps?.onInput?.(event);
          }}
          onChange={(event) => {
            const item = items.find(
              (option) => option.value === event.target.value
            );
            if (item) setSelectedItem(item);
            selectProps?.onChange?.(event);
          }}
        >
          {placeholder && !items.some((item) => item.value === '') && (
            <option value="">{placeholder}</option>
          )}
          {items.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>
      )}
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
          tabIndex={disabled ? -1 : 0}
          aria-label={ariaLabel}
          aria-disabled={disabled}
          aria-activedescendant={
            isDropdownVisible && filteredItems.length
              ? dropdownId + '-' + highlightedIndex
              : undefined
          }
          aria-expanded={isDropdownVisible}
          aria-haspopup="listbox"
          aria-controls={isDropdownVisible ? dropdownId : undefined}
          aria-labelledby={label ? labelId : undefined}
          onClick={() => !disabled && setIsDropdownVisible(!isDropdownVisible)}
          onKeyDown={navigate}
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
        {typeof document !== 'undefined' &&
          createPortal(
            <Presence
              show={isDropdownVisible}
              enter={popoverMotions[getPopoverSide()].enter}
              exit={popoverMotions[getPopoverSide()].exit}
              unmountOnExit
            >
              <View
                ref={dropdownRef}
                onKeyDown={navigate}
                id={dropdownId}
                role="listbox"
                aria-hidden={!isDropdownVisible || undefined}
                aria-labelledby={label ? labelId : undefined}
                data-state={isDropdownVisible ? 'open' : 'closed'}
                data-side={dropdownSide}
                {...dropdownStyles}
                enter={reducedMotion ? undefined : 'fadeUp'}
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
                          id={dropdownId + '-' + index}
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
                            {item.icon && (
                              <View flexShrink={0}>{item.icon}</View>
                            )}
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
                      {emptyText ?? 'No results found'}
                    </Text>
                  </Vertical>
                )}
              </View>
            </Presence>,
            triggerRef.current?.closest('dialog') ?? document.body
          )}
      </View>
    </Horizontal>
  );
};
export default ComboBoxView;
