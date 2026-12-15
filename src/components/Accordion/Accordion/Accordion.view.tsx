import React, {
  createContext,
  useContext,
  Children,
  cloneElement,
  isValidElement,
} from 'react';
import { View, Horizontal, Vertical, ViewProps } from 'app-studio';
import { AccordionContextType } from './Accordion.type';
import {
  AccordionTriggerProps,
  AccordionContentProps,
  AccordionItemProps,
} from './Accordion.props';
import { AccordionShapes, AccordionVariants } from './Accordion.style';
import {
  deepMerge,
  useDesignSystemComponentProps,
} from 'src/design-system/theme';
import { MOTION_EASE_OUT, useComponentMotion } from 'src/design-system/motion';
// Initializes the Accordion context with default values, providing a centralized store for managing accordion state and functionality across all related components.
const AccordionContext = createContext<AccordionContextType>({
  expandedItems: [],
  toggleItem: () => {},
  isItemExpanded: () => false,
  type: 'single',
  collapsible: false,
  baseId: '',
});
// The AccordionProvider component makes the Accordion context available to its children, encapsulating the state and logic for accordion behavior.
export const AccordionProvider: React.FC<{
  children: React.ReactNode;
  value: AccordionContextType;
}> = ({ children, value }) => {
  return (
    <AccordionContext.Provider value={value}>
      {children}
    </AccordionContext.Provider>
  );
};
export const useAccordionContext = () => {
  const context = useContext(AccordionContext);
  if (!context) {
    throw new Error(
      'useAccordionContext must be used within an AccordionProvider'
    );
  }
  return context;
};
export const AccordionItem: React.FC<AccordionItemProps> = ({
  value,
  children,
  isDisabled = false,
  views,
  ...props
}) => {
  const { isItemExpanded, baseId } = useAccordionContext();
  const designSystemAccordion = useDesignSystemComponentProps('accordion');
  const mergedViews = deepMerge(
    {
      item: designSystemAccordion.views?.container,
    },
    views
  );
  const isExpanded = isItemExpanded(value);
  const triggerId = `${baseId}-trigger-${value}`;
  const contentId = `${baseId}-content-${value}`;
  return (
    <View
      borderWidth={1}
      borderStyle="solid"
      borderColor="color-gray-200"
      overflow="hidden"
      opacity={isDisabled ? 0.5 : 1}
      pointerEvents={isDisabled ? 'none' : 'auto'}
      data-state={isExpanded ? 'open' : 'closed'}
      data-disabled={isDisabled ? '' : undefined}
      {...mergedViews?.item}
      {...props}
    >
      {React.Children.map(children, (child) => {
        if (React.isValidElement<Record<string, unknown>>(child)) {
          return React.cloneElement(child, {
            ...child.props,
            value,
            isExpanded,
            isDisabled,
            triggerId,
            contentId,
          });
        }
        return child;
      })}
    </View>
  );
};
export const AccordionTrigger: React.FC<
  AccordionTriggerProps & {
    value?: string;
    isExpanded?: boolean;
    isDisabled?: boolean;
    triggerId?: string;
    contentId?: string;
  }
> = ({
  children,
  value,
  isExpanded,
  isDisabled,
  triggerId,
  contentId,
  views,
  asChild = false,
  iconVariant: iconVariantProp,
  ...props
}) => {
  const {
    toggleItem,
    iconVariant: contextIconVariant,
    disableMotion,
  } = useAccordionContext();
  const { reduced, tokens, transition } = useComponentMotion(disableMotion);
  const effectiveIconVariant =
    iconVariantProp ?? contextIconVariant ?? 'chevron';
  const designSystemAccordion = useDesignSystemComponentProps('accordion');
  const mergedViews = deepMerge(
    {
      container: designSystemAccordion.views?.trigger,
    },
    views
  );
  const handleClick = () => {
    if (value && !isDisabled) {
      toggleItem(value);
    }
  };
  const triggerProps = {
    id: triggerId,
    'aria-expanded': isExpanded,
    'aria-controls': contentId,
    'aria-disabled': isDisabled,
    'data-state': isExpanded ? 'open' : 'closed',
    'data-disabled': isDisabled ? '' : undefined,
    onClick: handleClick,
    padding: 16,
    cursor: isDisabled ? 'not-allowed' : 'pointer',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    transition: transition('fast'),
    style: { backgroundColor: 'transparent' },
    ...mergedViews?.container,
    ...props,
  };
  if (asChild && isValidElement<Record<string, unknown>>(children)) {
    const child = Children.only(children);
    return cloneElement(child, { ...triggerProps, ...child.props });
  }
  return (
    <Horizontal {...triggerProps}>
      {children}
      <View
        width={24}
        height={24}
        flexShrink={0}
        display="flex"
        alignItems="center"
        justifyContent="center"
        transition={transition({
          duration: 'base',
          ease: 'out',
          properties: ['rotate', 'transform'],
        })}
        rotate={
          effectiveIconVariant === 'chevron'
            ? isExpanded
              ? 180
              : 0
            : undefined
        }
        {...mergedViews?.icon}
      >
        {effectiveIconVariant === 'plusMinus' ? (
          <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <line
              x1="3"
              y1="8"
              x2="13"
              y2="8"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <line
              x1="8"
              y1="3"
              x2="8"
              y2="13"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              style={{
                transformOrigin: '8px 8px',
                transform: isExpanded
                  ? 'rotate(90deg) scaleY(0)'
                  : 'rotate(0deg) scaleY(1)',
                opacity: isExpanded ? 0 : 1,
                transition: reduced
                  ? 'none'
                  : `transform ${tokens.duration.base}ms ${MOTION_EASE_OUT}, opacity ${tokens.duration.fast}ms ${MOTION_EASE_OUT}`,
              }}
            />
          </svg>
        ) : (
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <path
              d="M16.59 8.59L12 13.17L7.41 8.59L6 10L12 16L18 10L16.59 8.59Z"
              fill="currentColor"
            />
          </svg>
        )}
      </View>
    </Horizontal>
  );
};
export const AccordionContent: React.FC<
  AccordionContentProps & {
    isExpanded?: boolean;
    isDisabled?: boolean;
    triggerId?: string;
    contentId?: string;
  }
> = ({
  children,
  isExpanded,
  isDisabled,
  triggerId,
  contentId,
  views,
  ...props
}) => {
  const { disableMotion } = useAccordionContext();
  const { transition } = useComponentMotion(disableMotion);
  const designSystemAccordion = useDesignSystemComponentProps('accordion');
  const mergedViews = deepMerge(
    {
      container: designSystemAccordion.views?.content,
    },
    views
  );
  const open = Boolean(isExpanded);
  return (
    <View
      id={contentId}
      role="region"
      aria-labelledby={triggerId}
      aria-hidden={!open}
      display="grid"
      gridTemplateRows={open ? '1fr' : '0fr'}
      opacity={open ? 1 : 0}
      transition={transition({
        duration: 'base',
        ease: 'out',
        properties: ['grid-template-rows', 'opacity'],
      })}
      data-state={open ? 'open' : 'closed'}
      data-disabled={isDisabled ? '' : undefined}
      style={{ backgroundColor: 'transparent' }}
      {...mergedViews?.container}
      {...props}
    >
      <View overflow="hidden" minHeight={0}>
        <View padding={16}>{children}</View>
      </View>
    </View>
  );
};
export const AccordionView: React.FC<
  {
    children: React.ReactNode;
    shape?: 'square' | 'rounded';
    variant?: 'default' | 'outline' | 'filled';
    views?: any;
    baseId: string;
    type: 'single' | 'multiple';
    collapsible: boolean;
  } & ViewProps
> = ({
  children,
  shape = 'rounded',
  variant = 'default',
  views,
  baseId,
  type,
  collapsible,
  themeMode: elementMode,
  ...props
}) => {
  return (
    <Vertical
      width="100%"
      data-orientation="vertical"
      {...AccordionShapes[shape]}
      {...AccordionVariants[variant]}
      {...views?.container}
      {...props}
    >
      {children}
    </Vertical>
  );
};
