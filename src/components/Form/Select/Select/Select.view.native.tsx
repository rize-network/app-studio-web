/**
 * Select View Component (React Native)
 *
 * RN counterpart of Select.view.tsx. There is no native <select> on RN, so
 * we simulate it with a pressable field that opens a React Native <Modal/>
 * containing a scrollable list of options. Drops web-only concepts:
 * - <select>/<option> HTML elements
 * - HiddenSelect (no need to keep an a11y twin on RN)
 * - Portal + getBoundingClientRect-based dropdown positioning
 *   (position: fixed, window.innerHeight, etc.)
 * - document.addEventListener / closeAllSelects custom event
 * - cursor, hover transitions, chevron rotation transitions
 *
 * Native presentation uses the shared ActionSheet so selects, menus, and
 * pickers get the same bottom-sheet interaction model.
 */

import React from 'react';
import { Typography, Horizontal, Text, View } from 'app-studio';
import { ActionSheet } from '../../../ActionSheet/ActionSheet';
import { FieldContainer } from '../../../Input/FieldContainer/FieldContainer';
import { FieldContent } from '../../../Input/FieldContent/FieldContent';
import { FieldIcons } from '../../../Input/FieldIcons/FieldIcons';
import { FieldLabel } from '../../../Input/FieldLabel/FieldLabel';
import { FieldWrapper } from '../../../Input/FieldWrapper/FieldWrapper';
import { ChevronIcon, CloseIcon } from '../../../Icon/FixedIcons';
import {
  MultiSelectProps,
  SelectBoxProps,
  SelectViewProps,
} from './Select.props';
import { IconSizes, optionStyles, chipStyles } from './Select.style';

const withoutFieldShellView = <T extends Record<string, any>>(views?: T): T => {
  if (!views) return {} as T;
  const { container, content, ...layoutViews } = views;
  return layoutViews as T;
};

const fieldSizeStyles = {
  xs: { minHeight: 24, shellPaddingY: 6, shellPaddingX: 10 },
  sm: { minHeight: 32, shellPaddingY: 8, shellPaddingX: 10 },
  md: { minHeight: 40, shellPaddingY: 10, shellPaddingX: 12 },
  lg: { minHeight: 48, shellPaddingY: 12, shellPaddingX: 14 },
  xl: { minHeight: 56, shellPaddingY: 14, shellPaddingX: 16 },
} as const;

const SelectBox: React.FC<SelectBoxProps> = ({
  size = 'md',
  views = { field: {}, text: {} },
  value,
  isDisabled,
  placeholder,
  removeOption = () => {},
  options,
}) => {
  const fieldView = views?.field || {};
  const textView = views?.text || {};
  const fieldStyles = {
    width: '95%',
    paddingVertical: 4,
    fontSize: Typography.fontSizes[size],
    fontWeight: '400' as const,
    lineHeight: 20,
    color: isDisabled ? 'color-gray-400' : 'color-gray-900',
    ...fieldView,
    ...textView,
  };
  const option: any =
    options.length > 0 && options.find((option) => option.value === value);

  const isEmpty = value === '' || (Array.isArray(value) && value.length === 0);

  return (
    <Text {...fieldStyles}>
      {isEmpty && !!placeholder ? (
        placeholder
      ) : typeof value === 'string' ? (
        (option && option.label) ?? value
      ) : Array.isArray(value) && value.length > 0 ? (
        <Horizontal gap={6}>
          {value.map((opt) => (
            <MultiSelect key={opt} option={opt} removeOption={removeOption} />
          ))}
        </Horizontal>
      ) : (
        String(value ?? '')
      )}
    </Text>
  );
};

export const MultiSelect: React.FC<MultiSelectProps> = ({
  option,
  size = 'md',
  removeOption = () => {},
  ...props
}) => {
  const handlePress = () => removeOption(option);
  return (
    <Horizontal gap={6} alignItems="center" {...chipStyles} {...props}>
      <Text
        fontSize={Typography.fontSizes[size]}
        fontWeight="500"
        color="color-gray-700"
      >
        {option}
      </Text>
      <View onPress={handlePress}>
        <CloseIcon color="color-gray-500" widthHeight={IconSizes[size]} />
      </View>
    </Horizontal>
  );
};

const SelectView: React.FC<SelectViewProps> = ({
  id,
  name,
  label,
  value,
  placeholder,
  helperText,
  hide = false,
  error = false,
  isMulti = false,
  isFocused = false,
  isHovered = false,
  isDisabled = false,
  isReadOnly = false,
  options = [],
  shadow = {},
  size = 'md',
  shape = 'default',
  variant = 'default',
  themeContainer,
  views = {
    text: {},
    icon: {},
    dropDown: {},
    selectBox: {},
    label: {},
    helperText: {},
  },
  onChange = () => {},
  setHide = () => {},
  setValue = () => {},
  setIsHovered = () => {},
  setIsFocused = () => {},
  setHighlightedIndex,
  highlightedIndex,
  isScrollable: _isScrollable,
  ...props
}) => {
  const handlePressTrigger = () => {
    if (isDisabled || isReadOnly) return;
    const newHideState = !hide;
    setHide(newHideState);
    setIsFocused(!newHideState);
  };

  const handleSelect = (optionValue: string) => {
    // Mirrors the web view: `onChange` carries the next selection — the whole
    // array when `isMulti` — so a controlled parent can store what it gets.
    if (isMulti && Array.isArray(value)) {
      if (!value.includes(optionValue)) {
        const newValue = [...value, optionValue];
        setValue(newValue);
        if (onChange) onChange(newValue);
      }
    } else {
      setValue(optionValue);
      if (onChange) onChange(optionValue);
    }
    if (!isMulti) setHide(true);
  };

  const handleRemoveOption = (valueOption: string) => {
    if (Array.isArray(value) && value.includes(valueOption)) {
      const newValue = value.filter((option) => option !== valueOption);
      setValue(newValue);
      if (onChange) onChange(newValue);
    }
  };

  const isOptionSelected = (optionValue: string) => {
    if (Array.isArray(value)) return value.includes(optionValue);
    return value === optionValue;
  };

  const showLabel = !!label;
  const layoutViews = withoutFieldShellView(views);
  const canOpen = !isDisabled && !isReadOnly && options.length > 0;
  const selectedText = (Array.isArray(value) ? value : [value])
    .filter((selected) => selected !== '')
    .map(
      (selected) =>
        options.find((option) => option.value === selected)?.label ?? selected
    )
    .join(', ');

  return (
    <FieldContainer
      width="100%"
      helperText={helperText}
      error={error}
      views={layoutViews}
    >
      <FieldContent
        label={label}
        size={size}
        error={error}
        shape={shape}
        views={views}
        shadow={shadow}
        variant={variant}
        themeContainer={themeContainer}
        value={value}
        color={'theme-primary'}
        isHovered={isHovered}
        isDisabled={isDisabled}
        isReadOnly={isReadOnly}
        isFocused={isFocused}
        showLabel={showLabel}
        minHeight={fieldSizeStyles[size].minHeight}
        paddingTop={fieldSizeStyles[size].shellPaddingY}
        paddingBottom={fieldSizeStyles[size].shellPaddingY}
        paddingLeft={fieldSizeStyles[size].shellPaddingX}
        paddingRight={fieldSizeStyles[size].shellPaddingX}
        {...(views as any)?.content}
        onPress={canOpen ? handlePressTrigger : undefined}
        nativeID={props.nativeID ?? id}
        testID={props.testID}
        accessible
        accessibilityRole="combobox"
        accessibilityLabel={
          props.accessibilityLabel ??
          props['aria-label'] ??
          label ??
          placeholder
        }
        accessibilityState={{ expanded: !hide, disabled: !canOpen }}
        accessibilityValue={{ text: selectedText || placeholder }}
      >
        <FieldWrapper>
          {showLabel && (
            <FieldLabel
              error={error}
              views={{
                label: {
                  color: error ? 'theme-error' : 'theme-text',
                  ...views?.label,
                },
              }}
            >
              {label}
            </FieldLabel>
          )}
          <SelectBox
            options={options}
            size={size}
            views={views}
            value={value}
            isDisabled={isDisabled}
            placeholder={placeholder}
            removeOption={handleRemoveOption}
          />
        </FieldWrapper>
        <FieldIcons>
          {!isReadOnly && !isDisabled && (
            <ChevronIcon
              color="inherit"
              widthHeight={IconSizes[size]}
              orientation={hide ? 'down' : 'up'}
            />
          )}
        </FieldIcons>
      </FieldContent>

      <ActionSheet
        isOpen={!hide && options.length > 0}
        onClose={() => {
          setHide(true);
          setIsFocused(false);
        }}
        title={label}
        value={value}
        isMulti={isMulti}
        closeOnSelect={!isMulti}
        showCancel
        size={
          size === 'xs' || size === 'sm' ? 'sm' : size === 'xl' ? 'lg' : 'md'
        }
        items={options.map((option) => ({
          id: option.value,
          value: option.value,
          label: option.label,
          selected: isOptionSelected(option.value),
          onPress: () => handleSelect(option.value),
        }))}
        views={{
          sheet: (views as any)?.dropDown,
          item: optionStyles,
          itemLabel: (views as any)?.text,
        }}
      />
    </FieldContainer>
  );
};

export default SelectView;
