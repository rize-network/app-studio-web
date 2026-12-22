import React from 'react';
import { View, Horizontal, Text } from 'app-studio';
import { IconPickerViewProps } from './IconPicker.props';
import {
  DefaultIconPickerStyles,
  Sizes,
  Shapes,
  Variants,
} from './IconPicker.style';
import { TextField } from '../../Form/TextField/TextField';
import { Icon, ChevronIcon } from '../../Icon/Icon';
import { getRegisteredIconLoader } from '../../Icon/Icon.frame';
import { loadLucideIcon } from './IconPicker.loader';

// Runs an action from the keys that activate a button.
const onActivate =
  (action: () => void) => (event: React.KeyboardEvent<HTMLElement>) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    action();
  };

const IconPickerView: React.FC<IconPickerViewProps> = ({
  label,
  placeholder = 'Select an icon',
  helperText,
  views = {},
  size = 'md',
  shape = 'default',
  variant = 'default',
  error = false,
  isDisabled = false,
  isReadOnly = false,
  showSearch = true,
  isOpen,
  selectedIcon,
  searchQuery,
  filteredIcons,
  handleToggle,
  handleIconSelect,
  handleSearchChange,
  triggerRef,
  dropdownRef,
  handleClose,
  onChange,
  value,
  defaultValue,
  onOpen,
  onClose,
  closeOnSelect,
  ...props
}) => {
  const isInert = isDisabled || isReadOnly;
  const loader = getRegisteredIconLoader().loader ?? loadLucideIcon;
  const containerStyles = {
    ...DefaultIconPickerStyles.container,
    ...views?.container,
  };
  const triggerStyles = {
    ...DefaultIconPickerStyles.trigger,
    ...Sizes[size],
    ...Shapes[shape],
    ...Variants[variant],
    ...(error && { borderColor: 'color-red-500' }),
    ...(isDisabled && { opacity: 0.6, cursor: 'not-allowed' }),
    ...(!isDisabled &&
      !isReadOnly && {
        _hover: {
          borderColor: 'color-gray-300',
        },
      }),
    ...views?.trigger,
  };
  const dropdownStyles = {
    ...DefaultIconPickerStyles.dropdown,
    ...views?.dropdown,
  };
  const iconGridStyles = {
    ...DefaultIconPickerStyles.iconGrid,
    ...views?.iconGrid,
  };
  return (
    <View {...containerStyles} {...props}>
      {label && (
        <Text
          fontSize={size === 'xs' ? '12px' : size === 'sm' ? '14px' : '16px'}
          fontWeight="500"
          color="color-gray-700"
          marginBottom="4px"
          {...views?.label}
        >
          {label}
        </Text>
      )}
      <View
        ref={triggerRef}
        role="button"
        tabIndex={isDisabled ? -1 : 0}
        aria-label={
          label ? `${label}: ${selectedIcon ?? placeholder}` : undefined
        }
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-disabled={isDisabled || undefined}
        onClick={isInert ? undefined : handleToggle}
        onKeyDown={isInert ? undefined : onActivate(handleToggle)}
        {...triggerStyles}
      >
        <Horizontal alignItems="center" gap={8} width="100%">
          {selectedIcon ? (
            <Horizontal alignItems="center" gap={8} width="100%">
              <Icon name={selectedIcon} loader={loader} widthHeight={16} />
              <Text
                color="color-gray-800"
                fontSize="inherit"
                style={{
                  flex: 1,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {selectedIcon}
              </Text>
            </Horizontal>
          ) : (
            <Text color="color-gray-500" fontSize="inherit">
              {placeholder}
            </Text>
          )}
        </Horizontal>
        {!isReadOnly && !isDisabled && (
          <ChevronIcon
            widthHeight={16}
            color="color-gray-500"
            orientation={isOpen ? 'up' : 'down'}
          />
        )}
      </View>
      {isOpen && (
        <View
          ref={dropdownRef}
          onKeyDown={(event: React.KeyboardEvent) => {
            if (event.key === 'Escape') handleClose();
          }}
          {...dropdownStyles}
        >
          {showSearch && (
            <View
              {...DefaultIconPickerStyles.searchInput}
              {...views?.searchInput}
            >
              <TextField
                placeholder="Search icons..."
                value={searchQuery}
                onChange={(value) => handleSearchChange(value)}
                size="sm"
                autoFocus
              />
            </View>
          )}
          <View
            role="listbox"
            aria-label={label ?? placeholder}
            {...iconGridStyles}
          >
            {filteredIcons.length > 0 ? (
              filteredIcons.map((iconName) => (
                <View
                  key={iconName}
                  {...DefaultIconPickerStyles.iconItem}
                  role="option"
                  tabIndex={0}
                  aria-label={iconName}
                  aria-selected={selectedIcon === iconName}
                  onClick={() => handleIconSelect(iconName)}
                  onKeyDown={onActivate(() => handleIconSelect(iconName))}
                  title={iconName}
                  _hover={{
                    backgroundColor: 'color-gray-50',
                    transform: 'scale(1.05)',
                  }}
                  backgroundColor={
                    selectedIcon === iconName ? 'color-blue-50' : 'transparent'
                  }
                  boxSizing="border-box"
                  borderWidth="1px"
                  borderStyle="solid"
                  borderColor={
                    selectedIcon === iconName ? 'color-blue-200' : 'transparent'
                  }
                  {...views?.iconItem}
                >
                  <Icon name={iconName} loader={loader} widthHeight={20} />
                </View>
              ))
            ) : (
              <View
                gridColumn="1 / -1"
                padding="20px"
                textAlign="center"
                color="color-gray-500"
              >
                <Text fontSize="14px">No icons found</Text>
              </View>
            )}
          </View>
        </View>
      )}
      {helperText && (
        <Text
          color={error ? 'theme-error' : 'color-gray-600'}
          marginTop="4px"
          {...views?.helperText}
        >
          {helperText}
        </Text>
      )}
    </View>
  );
};
export default IconPickerView;
