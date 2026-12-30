import React, { useId, useState } from 'react';
import { Element, Horizontal, View } from 'app-studio';
import { ChevronIcon } from '../../Icon/FixedIcons';
import { useComponentMotion } from '../../../design-system/motion';
import type { DisclosureProps, DisclosureVariant } from './Disclosure.props';

const CONTAINER_VARIANTS: Record<DisclosureVariant, Record<string, any>> = {
  default: {
    borderWidth: 1,
    borderStyle: 'solid',
    borderColor: 'theme-border',
    borderRadius: 10,
    backgroundColor: 'theme-surface',
  },
  subtle: {
    borderWidth: 0,
    borderRadius: 10,
    backgroundColor: 'theme-canvas',
  },
  ghost: {
    borderWidth: 0,
    borderRadius: 8,
    backgroundColor: 'transparent',
  },
  bordered: {
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderLeftWidth: 0,
    borderRightWidth: 0,
    borderStyle: 'solid',
    borderColor: 'theme-border',
    borderRadius: 0,
    backgroundColor: 'transparent',
  },
};

export const DisclosureView: React.FC<DisclosureProps> = ({
  trigger,
  children,
  isOpen: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  isDisabled = false,
  variant = 'default',
  chevronPosition = 'right',
  meta,
  ariaLabel,
  keepMounted = true,
  disableMotion,
  views,
  ...props
}) => {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
  const open = controlledOpen !== undefined ? controlledOpen : uncontrolledOpen;
  const generatedId = useId();
  const triggerId = `disclosure-trigger-${generatedId}`;
  const panelId = `disclosure-panel-${generatedId}`;
  const { transition } = useComponentMotion(disableMotion);

  const toggle = () => {
    if (isDisabled) return;
    const next = !open;
    if (controlledOpen === undefined) {
      setUncontrolledOpen(next);
    }
    onOpenChange?.(next);
  };

  const chevron = (
    <View
      display="inline-flex"
      alignItems="center"
      justifyContent="center"
      width={20}
      height={20}
      flexShrink={0}
      aria-hidden="true"
      transition={transition({
        duration: 'base',
        ease: 'out',
        properties: ['rotate', 'transform'],
      })}
      rotate={
        chevronPosition === 'left' ? (open ? 90 : 0) : open ? 180 : 0
      }
      {...views?.chevron}
    >
      <ChevronIcon
        widthHeight={16}
        orientation={chevronPosition === 'left' ? 'right' : 'down'}
        aria-hidden="true"
      />
    </View>
  );

  return (
    <View
      data-disclosure=""
      data-state={open ? 'open' : 'closed'}
      data-disabled={isDisabled ? '' : undefined}
      width="100%"
      overflow="hidden"
      boxSizing="border-box"
      opacity={isDisabled ? 0.55 : 1}
      {...CONTAINER_VARIANTS[variant]}
      {...props}
      {...views?.container}
    >
      <Element
        as="button"
        type="button"
        id={triggerId}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={ariaLabel}
        disabled={isDisabled || undefined}
        data-state={open ? 'open' : 'closed'}
        onClick={toggle}
        width="100%"
        minWidth={44}
        minHeight={44}
        display="flex"
        flexDirection="row"
        alignItems="center"
        justifyContent="space-between"
        gap={8}
        paddingVertical={10}
        paddingHorizontal={12}
        borderWidth={0}
        backgroundColor="transparent"
        color="theme-text"
        fontSize={14}
        fontWeight={500}
        cursor={isDisabled ? 'not-allowed' : 'pointer'}
        boxSizing="border-box"
        _hover={
          isDisabled ? undefined : { backgroundColor: 'color-gray-500-100' }
        }
        _focusVisible={{
          outline: '2px solid theme-primary',
          outlineOffset: -2,
        }}
        style={{ fontFamily: 'inherit', textAlign: 'left' }}
        {...views?.trigger}
      >
        <Horizontal
          alignItems="center"
          gap={8}
          flex={1}
          minWidth={0}
        >
          {chevronPosition === 'left' && chevron}
          <View flex={1} minWidth={0}>
            {trigger}
          </View>
        </Horizontal>
        <Horizontal alignItems="center" gap={8} flexShrink={0}>
          {meta}
          {chevronPosition === 'right' && chevron}
        </Horizontal>
      </Element>

      <View
        id={panelId}
        role="region"
        aria-labelledby={triggerId}
        aria-hidden={!open || undefined}
        data-state={open ? 'open' : 'closed'}
        display="grid"
        gridTemplateRows={open ? '1fr' : '0fr'}
        opacity={open ? 1 : 0}
        transition={transition({
          duration: 'base',
          ease: 'out',
          properties: ['grid-template-rows', 'opacity'],
        })}
        {...views?.panel}
      >
        <View
          overflow="hidden"
          minHeight={0}
          style={{ visibility: open ? 'visible' : 'hidden' }}
        >
          {keepMounted || open ? (
            <View
              paddingHorizontal={12}
              paddingBottom={12}
              paddingTop={4}
              boxSizing="border-box"
              {...views?.content}
            >
              {children}
            </View>
          ) : null}
        </View>
      </View>
    </View>
  );
};
