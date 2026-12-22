import React, { useCallback } from 'react';
import { Horizontal } from 'app-studio';
import { Text } from 'app-studio';
import { View } from 'app-studio';
import { FieldContainer } from '../../../Input/FieldContainer/FieldContainer';
import { InfoIcon } from '../../../Icon/Icon';
import { SelectorViewProps } from './Selector.props';
import { Option } from './Selector.type';

const SelectorView: React.FC<SelectorViewProps> = ({
  id,
  name,
  label,
  value,
  views = {},
  options = [],
  helperText,
  error = false,
  isDisabled = false,
  isReadOnly = false,
  onChange = () => {},
  setValue = () => {},
  // Internal state plumbing and field-shell props with no DOM equivalent on
  // this control: pulled out so they stay off the rendered elements.
  hide,
  setHide,
  isHovered,
  setIsHovered,
  isFocused,
  setIsFocused,
  placeholder,
  isMulti,
  shape,
  variant,
  size,
  shadow,
  isScrollable,
  // Pulled out so an explicit caller label can name the group; the visible
  // label names it via `aria-labelledby` otherwise.
  'aria-label': ariaLabel,
  ...props
}) => {
  const generatedId = React.useId();
  const selectorId = id ?? generatedId;
  const labelId = `${selectorId}-label`;
  const helperTextId = `${selectorId}-helper-text`;
  const hasHelper = Boolean(helperText);

  const handleCallback = useCallback(
    (option: Option) => {
      if (isDisabled || isReadOnly) return;
      setValue(option.value);
      if (onChange) onChange(option.value);
    },
    [setValue, onChange, isDisabled, isReadOnly]
  );

  // A radio group is one tab stop, and the arrows move the choice inside it.
  const handleKeyDown = (
    event: React.KeyboardEvent<HTMLElement>,
    index: number
  ) => {
    const last = options.length - 1;
    const next =
      event.key === 'ArrowRight' || event.key === 'ArrowDown'
        ? (index + 1) % options.length
        : event.key === 'ArrowLeft' || event.key === 'ArrowUp'
        ? (index + last) % options.length
        : event.key === 'Home'
        ? 0
        : event.key === 'End'
        ? last
        : -1;
    if (next === -1) return;
    event.preventDefault();
    handleCallback(options[next]);
    event.currentTarget.parentElement
      ?.querySelectorAll<HTMLElement>('[role="radio"]')
      [next]?.focus();
  };
  const focusableIndex = Math.max(
    0,
    options.findIndex((option) => option.value === value)
  );

  return (
    <FieldContainer id={selectorId} width="100%" views={views} {...props}>
      {label && (
        <Horizontal
          fontSize="10px"
          letterSpacing="wider"
          color="color-black-500"
          fontWeight="bold"
          marginBottom={12}
          alignItems="center"
          gap={6}
          style={{ textTransform: 'uppercase' }}
        >
          <InfoIcon widthHeight={14} /> <Text id={labelId}>{label}</Text>
        </Horizontal>
      )}
      <Horizontal
        gap={0}
        // A single-choice segmented control is a radio group: without the role
        // the options are anonymous buttons and the group has no name at all.
        role="radiogroup"
        aria-labelledby={!ariaLabel && label ? labelId : undefined}
        aria-label={ariaLabel}
        aria-describedby={hasHelper ? helperTextId : undefined}
        aria-readonly={isReadOnly || undefined}
        aria-invalid={error ? true : undefined}
      >
        {options.map((option, index, arr) => {
          const isSelected = value === option.value;
          const accent = option.color ?? 'theme-primary';
          const borderToken = isSelected ? accent : 'color-gray-200';
          const textToken = isSelected ? accent : 'color-gray-500';
          const isFirst = index === 0;
          const isLast = index === arr.length - 1;

          return (
            <View
              key={option.value}
              as="button"
              fontFamily="inherit"
              type="button"
              role="radio"
              aria-checked={isSelected}
              disabled={isDisabled}
              tabIndex={index === focusableIndex ? 0 : -1}
              onClick={() => handleCallback(option)}
              onKeyDown={(event: React.KeyboardEvent<HTMLElement>) =>
                handleKeyDown(event, index)
              }
              flex={1}
              // Segments stay on one line and ellipsise. Without this a long
              // option label wrapped word-by-word inside its segment, turning a
              // single-row control into a multi-line block (three long options
              // in a narrow column reached ~100px tall).
              //
              // `minWidth: 0` is required: a `flex: 1` child will not shrink
              // below its content width while `min-width` is `auto`, so the
              // ellipsis would never appear.
              minWidth={0}
              whiteSpace="nowrap"
              overflow="hidden"
              textOverflow="ellipsis"
              textAlign="center"
              paddingVertical={6}
              paddingHorizontal={12}
              fontSize="12px"
              fontWeight="500"
              cursor={
                isDisabled ? 'not-allowed' : isReadOnly ? 'default' : 'pointer'
              }
              backgroundColor="transparent"
              color={textToken}
              borderStyle="solid"
              borderColor={borderToken}
              // Share one edge without changing the box on selection.
              borderWidth={1}
              marginLeft={isFirst ? 0 : -1}
              borderRadius={
                isFirst ? '6px 0 0 6px' : isLast ? '0 6px 6px 0' : '0'
              }
              zIndex={isSelected ? 1 : 0}
              {...views.item}
            >
              {option.label}
            </View>
          );
        })}
      </Horizontal>
      <input
        type="hidden"
        id={`${selectorId}-input`}
        name={name}
        value={Array.isArray(value) ? value.join(',') : value}
        onChange={() => {}}
      />
      {hasHelper && (
        <Text
          id={helperTextId}
          fontSize="11px"
          lineHeight="16px"
          marginTop={0}
          fontWeight={error ? '500' : '400'}
          color={error ? 'theme-error' : 'color-gray-500'}
          transition={{ duration: 'fast', properties: ['opacity'] }}
          {...views.helperText}
        >
          {helperText}
        </Text>
      )}
    </FieldContainer>
  );
};

export default SelectorView;
