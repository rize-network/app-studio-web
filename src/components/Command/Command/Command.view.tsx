import React, { createContext, useContext, useRef } from 'react';
import { Presence, View, Text, Vertical, Horizontal } from 'app-studio';
import { SearchIcon } from '../../Icon/Icon';
import { CommandOverlay } from './CommandOverlay';
import { CommandTextInput } from './CommandTextInput';
import {
  CommandProps,
  CommandInputProps,
  CommandListProps,
  CommandGroupProps,
  CommandItemProps,
  CommandEmptyProps,
} from './Command.props';
import {
  CommandSizes,
  CommandVariants,
  CommandInputStyles,
  CommandListStyles,
  CommandGroupStyles,
  CommandGroupHeadingStyles,
  CommandItemStyles,
  CommandItemSelectedStyles,
  CommandItemDisabledStyles,
  CommandItemIconStyles,
  CommandItemContentStyles,
  CommandItemNameStyles,
  CommandItemDescriptionStyles,
  CommandItemShortcutStyles,
  CommandEmptyStyles,
  CommandFooterStyles,
} from './Command.style';
import { CommandItem as CommandItemInterface } from './Command.type';
import { OVERLAY_MOTION, useComponentMotion } from 'src/design-system/motion';
// Defines the shape of the context object, specifying the types for search state, selected index, filtered commands, and the item selection handler.
interface CommandContextType {
  search: string;
  setSearch: (value: string) => void;
  selectedIndex: number;
  setSelectedIndex: (index: number) => void;
  filteredCommands: CommandItemInterface[];
  onSelect: (item: CommandItemInterface) => void;
}
// Initializes the React context for the Command component, providing default values for search state, selected index, filtered commands, and selection handler.
const CommandContext = createContext<CommandContextType>({
  search: '',
  setSearch: () => {},
  selectedIndex: 0,
  setSelectedIndex: () => {},
  filteredCommands: [],
  onSelect: () => {},
});
// A custom hook that allows child components to easily access the values provided by the CommandContext.
export const useCommandContext = () => useContext(CommandContext);
// Provides the CommandContext to its children, making the search state, selected index, filtered commands, and item selection logic available throughout the command UI hierarchy.
export const CommandProvider: React.FC<{
  value: CommandContextType;
  children: React.ReactNode;
}> = ({ value, children }) => {
  return (
    <CommandContext.Provider value={value}>{children}</CommandContext.Provider>
  );
};
// Renders the input field for searching commands. It manages its own focus on mount and handles value changes.
export const CommandInput: React.FC<CommandInputProps> = ({
  value,
  onValueChange,
  placeholder = 'Type a command or search...',
  views,
  ...props
}) => {
  // Creates a ref to directly access the underlying HTML input element, primarily used for focusing the input.
  const inputRef = useRef<any>(null);
  // A React effect hook that automatically focuses the input field when the component mounts.
  React.useEffect(() => {
    if (inputRef.current) {
      inputRef.current.focus();
    }
  }, []);
  return (
    <View {...CommandInputStyles} {...views?.container} {...props}>
      <SearchIcon widthHeight={16} color="color-gray-400" marginRight="8px" />
      <CommandTextInput
        width="100%"
        border="none"
        outline="none"
        backgroundColor="transparent"
        fontSize="14px"
        {...views?.input}
        value={value}
        onValueChange={onValueChange}
        placeholder={placeholder}
        ref={inputRef}
      />
    </View>
  );
};
export const CommandList: React.FC<CommandListProps> = ({
  children,
  views,
  ...props
}) => {
  return (
    <View {...CommandListStyles} {...views?.container} {...props}>
      {children}
    </View>
  );
};
export const CommandGroup: React.FC<CommandGroupProps> = ({
  heading,
  children,
  views,
  ...props
}) => {
  return (
    <View {...CommandGroupStyles} {...views?.container} {...props}>
      <Text {...CommandGroupHeadingStyles} {...views?.heading}>
        {heading}
      </Text>
      {children}
    </View>
  );
};
export const CommandItem: React.FC<CommandItemProps> = ({
  item,
  selected = false,
  onSelect,
  views,
  ...props
}) => {
  const { transition } = useComponentMotion();
  const handleClick = () => {
    if (!item.disabled && onSelect) {
      onSelect();
    }
  };
  return (
    <Horizontal
      {...CommandItemStyles}
      {...(selected ? CommandItemSelectedStyles : {})}
      {...(item.disabled ? CommandItemDisabledStyles : {})}
      transition={transition('fast')}
      onPress={handleClick}
      onClick={handleClick}
      {...views?.container}
      {...props}
    >
      {item.icon && (
        <View {...CommandItemIconStyles} {...views?.icon}>
          {item.icon}
        </View>
      )}
      <Vertical {...CommandItemContentStyles} {...views?.content}>
        <Text {...CommandItemNameStyles} {...views?.name}>
          {item.name}
        </Text>
        {item.description && (
          <Text {...CommandItemDescriptionStyles} {...views?.description}>
            {item.description}
          </Text>
        )}
      </Vertical>
      {item.shortcut && (
        <Text {...CommandItemShortcutStyles} {...views?.shortcut}>
          {item.shortcut}
        </Text>
      )}
    </Horizontal>
  );
};
export const CommandEmpty: React.FC<CommandEmptyProps> = ({
  children = 'No results found.',
  views,
  ...props
}) => {
  return (
    <View {...CommandEmptyStyles} {...views?.container} {...props}>
      {children}
    </View>
  );
};
export const CommandView: React.FC<
  CommandProps & {
    search: string;
    setSearch: (value: string) => void;
    selectedIndex: number;
    setSelectedIndex: (index: number) => void;
    filteredCommands: CommandItemInterface[];
    filteredGroups: any[];
    listRef: React.RefObject<HTMLDivElement | null>;
  }
> = ({
  open,
  onOpenChange,
  groups = [],
  commands = [],
  placeholder,
  size = 'md',
  variant = 'default',
  emptyState,
  footer,
  search,
  setSearch,
  selectedIndex,
  setSelectedIndex,
  filteredCommands,
  filteredGroups,
  listRef,
  views,
  filter,
  ...props
}) => {
  const handleItemSelect = React.useCallback(
    (item: CommandItemInterface) => {
      if (item.disabled) return;
      item.onSelect();
      onOpenChange(false);
      setSearch('');
    },
    [onOpenChange, setSearch]
  );
  const contextValue = React.useMemo(
    () => ({
      search,
      setSearch,
      selectedIndex,
      setSelectedIndex,
      filteredCommands,
      onSelect: handleItemSelect,
    }),
    [
      search,
      selectedIndex,
      filteredCommands,
      handleItemSelect,
      setSearch,
      setSelectedIndex,
    ]
  );
  const hasGroups = groups.length > 0;
  const isEmpty = filteredCommands.length === 0;
  return (
    <CommandOverlay open={open} onClose={() => onOpenChange(false)} {...props}>
      <CommandProvider value={contextValue}>
        <Presence
          show={open}
          enter={OVERLAY_MOTION.modalEnter}
          exit={OVERLAY_MOTION.modalExit}
          unmountOnExit={false}
          appear
        >
          <View
            borderRadius="12px"
            overflow="hidden"
            display="flex"
            flexDirection="column"
            data-state={open ? 'open' : 'closed'}
            {...CommandSizes[size]}
            {...CommandVariants[variant]}
            {...views?.container}
            onClick={(e: React.MouseEvent) => e.stopPropagation()}
          >
            <CommandInput
              value={search}
              onValueChange={setSearch}
              placeholder={placeholder}
              views={views?.searchInput}
            />
            <View ref={listRef} flex={1} overflow="auto" {...views?.list}>
              {isEmpty ? (
                emptyState ? (
                  emptyState
                ) : (
                  <CommandEmpty views={views?.empty} />
                )
              ) : hasGroups ? (
                filteredGroups.map((group) => (
                  <CommandGroup
                    key={group.id}
                    heading={group.name}
                    views={views?.groupHeading}
                  >
                    {group.commands.map((item: any) => {
                      const commandIndex = filteredCommands.findIndex(
                        (cmd) => cmd.id === item.id
                      );
                      return (
                        <CommandItem
                          key={item.id}
                          item={item}
                          selected={commandIndex === selectedIndex}
                          onSelect={() => handleItemSelect(item)}
                          data-index={commandIndex}
                          views={{
                            container: views?.item,
                            icon: views?.icon,
                            content: views?.content,
                            name: views?.name,
                            description: views?.description,
                            shortcut: views?.shortcut,
                          }}
                        />
                      );
                    })}
                  </CommandGroup>
                ))
              ) : (
                filteredCommands.map((item, index) => (
                  <CommandItem
                    key={item.id}
                    item={item}
                    selected={index === selectedIndex}
                    onSelect={() => handleItemSelect(item)}
                    data-index={index}
                    views={{
                      container: views?.item,
                      icon: views?.icon,
                      content: views?.content,
                      name: views?.name,
                      description: views?.description,
                      shortcut: views?.shortcut,
                    }}
                  />
                ))
              )}
            </View>
            {footer && (
              <View {...CommandFooterStyles} {...views?.footer}>
                {footer}
              </View>
            )}
          </View>
        </Presence>
      </CommandProvider>
    </CommandOverlay>
  );
};
