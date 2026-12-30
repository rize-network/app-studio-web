/**
 * TextField View Component
 *
 * Renders a text input field with various styles and states
 * according to the design guidelines.
 */

import React from 'react';
import { Input, useTheme } from 'app-studio';
import { FieldContainer } from '../../../Input/FieldContainer/FieldContainer';
import { FieldContent } from '../../../Input/FieldContent/FieldContent';
import { FieldIcons } from '../../../Input/FieldIcons/FieldIcons';
import { FieldLabel } from '../../../Input/FieldLabel/FieldLabel';
import { FieldWrapper } from '../../../Input/FieldWrapper/FieldWrapper';
import { CloseIcon } from '../../../Icon/FixedIcons';
import { TextFieldViewProps } from './TextField.props';

const TextFieldView: React.FC<TextFieldViewProps> = ({
  id,
  name,
  label,
  hint,
  value,
  onChange,
  left,
  right,
  helperText,
  placeholder,
  onChangeText,
  shadow = {},
  views = { container: {}, field: {}, label: {}, helperText: {}, text: {} },
  themeContainer,
  size = 'md',
  shape = 'default',
  variant = 'default',
  error = false,
  isFocused = false,
  isHovered = false,
  isDisabled = false,
  isReadOnly = false,
  isClearable = true,
  isAutoFocus = false,
  isRequired,
  required,
  labelProps,
  isMultiline,
  multiline,
  rows,
  leftIcon,
  rightIcon,
  setHint = () => {},
  setIsFocused = () => {},
  setIsHovered = () => {},
  setValue = () => {},
  onClick = () => {},
  onFocus,
  onBlur = () => {},
  themeMode: elementMode,
  inputRef,
  preventMobileZoom = true,
  ...props
}) => {
  const generatedId = React.useId();
  const fieldId = id ?? generatedId;
  const isTextArea = isMultiline ?? multiline ?? false;
  // A message (not a bare `true`) is rendered under the field: point to it.
  const errorId = error && error !== true ? `${fieldId}-error` : undefined;
  const { getColor, themeMode } = useTheme();
  const IconColor = getColor(isDisabled ? 'color-gray-400' : 'color-gray-500', {
    themeMode: elementMode ? elementMode : themeMode,
  });
  const showLabel = !!label;
  const fieldSizeStyles = {
    xs: {
      minHeight: 24,
      shellPaddingY: 6,
      shellPaddingX: 10,
      fontSize: 12,
      lineHeight: '16px',
    },
    sm: {
      minHeight: 32,
      shellPaddingY: 8,
      shellPaddingX: 10,
      fontSize: 12,
      lineHeight: '16px',
    },
    md: {
      minHeight: 40,
      shellPaddingY: 10,
      shellPaddingX: 12,
      fontSize: 14,
      lineHeight: '20px',
    },
    lg: {
      minHeight: 48,
      shellPaddingY: 12,
      shellPaddingX: 14,
      fontSize: 16,
      lineHeight: '24px',
    },
    xl: {
      minHeight: 56,
      shellPaddingY: 14,
      shellPaddingX: 16,
      fontSize: 18,
      lineHeight: '28px',
    },
  } as const;
  const fieldView = views?.field || {};
  const hasExplicitFontSize =
    (props as any).fontSize !== undefined ||
    (fieldView as any).fontSize !== undefined;
  const shouldPreventMobileZoom =
    preventMobileZoom &&
    !hasExplicitFontSize &&
    fieldSizeStyles[size].fontSize < 16;
  const existingFieldMedia = (fieldView as any).media;
  const existingPropMedia = (props as any).media;
  const mergedMedia = shouldPreventMobileZoom
    ? {
        ...existingFieldMedia,
        ...existingPropMedia,
        xs: {
          fontSize: 16,
          ...(existingFieldMedia?.xs ?? {}),
          ...(existingPropMedia?.xs ?? {}),
        },
        sm: {
          fontSize: 16,
          ...(existingFieldMedia?.sm ?? {}),
          ...(existingPropMedia?.sm ?? {}),
        },
      }
    : existingFieldMedia || existingPropMedia
    ? {
        ...existingFieldMedia,
        ...existingPropMedia,
      }
    : undefined;
  const autofillShadow = '0 0 0 1000px var(--theme-canvas) inset';
  const fieldStyles = {
    margin: 0,
    paddingVertical: 0,
    paddingLeft: 0,
    paddingRight: 0,
    boxSizing: 'border-box' as const,
    width: '100%',
    minHeight: 'auto',
    border: 'none',
    backgroundColor: 'transparent',
    fontSize: fieldSizeStyles[size].fontSize,
    letterSpacing: '-0.01em',
    fontWeight: 400,
    color: isDisabled ? 'color-gray-400' : 'color-gray-900',
    cursor: isDisabled ? 'not-allowed' : 'text',
    opacity: isDisabled ? 0.7 : 1,
    transition: 'color 0.2s ease, opacity 0.2s ease',
    _focus: {
      outline: 'none',
      _placeholder: {
        opacity: 0.7,
      },
    },
    _placeholder: {
      color: 'color-gray-400',
      opacity: 1,
      transition: 'opacity 0.2s ease-out',
    },
    _selection: {
      backgroundColor:
        'color-mix(in srgb, var(--theme-primary) 20%, transparent)',
    },
    _webkitAutofill: {
      boxShadow: autofillShadow,
      WebkitBoxShadow: autofillShadow,
      WebkitTextFillColor: 'var(--theme-text)',
      transition: 'background-color 5000s ease-in-out 0s',
    },
    _webkitContactsAutoFillButton: {
      visibility: 'hidden',
      pointerEvents: 'none',
      position: 'absolute',
      right: 0,
    } as const,
    ...fieldView,
  };
  const handleFocus = () => {
    setIsFocused(true);
    if (onFocus) onFocus();
  };
  const handleMouseEnter = () => setIsHovered(true);
  const handleMouseLeave = () => setIsHovered(false);
  const handleBlur = (event: any) => {
    if (onBlur) onBlur(event);
    setIsFocused(false);
  };
  const handleChange = (event: React.ChangeEvent<any> | string) => {
    if (typeof event === 'string') {
      setValue(event);
      if (onChangeText) onChangeText(event);
      if (onChange) onChange(event);
    } else {
      setValue(event.target.value);
      if (onChangeText) onChangeText(event.target.value);
      if (onChange) onChange(event.target.value);
    }
  };
  const handleClear = () => {
    setValue('');
    // Both change callbacks fire unconditionally — gating `onChangeText` on
    // `onChange` being present meant the clear button was a no-op for every
    // consumer that only passes `onChangeText` (which is what the Formik
    // wrapper does for text fields).
    if (onChangeText) onChangeText('');
    if (onChange) onChange('');
    onBlur({ target: { name } });
  };
  const {
    container: _shellContainer,
    content: _shellContent,
    ...layoutViews
  } = views || {};
  return (
    <FieldContainer
      helperText={helperText}
      error={error}
      errorId={errorId}
      views={layoutViews}
    >
      <FieldContent
        label={label}
        size={size}
        error={error}
        shape={shape}
        views={views}
        themeContainer={themeContainer}
        shadow={shadow}
        variant={variant}
        value={value}
        color={'theme-primary'}
        isHovered={isHovered}
        isDisabled={isDisabled}
        isReadOnly={isReadOnly}
        isFocused={isFocused}
        showLabel={showLabel}
        // Sizing comes from FieldContent's shared scale (`Input/fieldSizes`),
        // so every field control agrees on what `md` means.
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
      >
        {left}
        {leftIcon && <FieldIcons>{leftIcon}</FieldIcons>}
        <FieldWrapper>
          {showLabel && (
            <FieldLabel
              htmlFor={fieldId}
              color={'theme-primary'}
              error={error}
              {...labelProps}
              {...views?.label}
            >
              {label}
            </FieldLabel>
          )}
          <Input
            ref={inputRef}
            {...(isTextArea
              ? { as: 'textarea', rows: rows ?? 5 }
              : { type: 'text' })}
            id={fieldId}
            name={name}
            readOnly={isReadOnly}
            disabled={isDisabled}
            autoFocus={isAutoFocus}
            aria-invalid={error ? true : undefined}
            aria-describedby={errorId}
            {...(isRequired ?? required
              ? { required: true, 'aria-required': true }
              : {})}
            placeholder={placeholder || hint}
            onFocus={handleFocus}
            onBlur={handleBlur}
            autoComplete="off"
            {...fieldStyles}
            {...props}
            {...(mergedMedia ? { media: mergedMedia } : {})}
            onChange={handleChange}
            value={value}
          />
        </FieldWrapper>
        {isClearable && value && !isReadOnly && !isDisabled && (
          <FieldIcons>
            <CloseIcon
              size={20}
              color={IconColor}
              onClick={handleClear}
              cursor="pointer"
              borderRadius="50%"
              transition="background-color 0.2s ease, transform 0.2s ease"
              _hover={{
                backgroundColor: 'color-gray-100',
                transform: 'scale(1.05)',
              }}
              _active={{
                transform: 'scale(0.95)',
              }}
            />
          </FieldIcons>
        )}
        {rightIcon && <FieldIcons>{rightIcon}</FieldIcons>}
        {right}
      </FieldContent>
    </FieldContainer>
  );
};
export default TextFieldView;
