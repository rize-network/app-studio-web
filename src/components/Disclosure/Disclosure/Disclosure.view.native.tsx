import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable } from 'react-native';
import { Horizontal, Text, View } from 'app-studio';
import { ChevronIcon } from '../../Icon/FixedIcons';
import { useComponentMotion } from '../../../design-system/motion';
import type { DisclosureProps, DisclosureVariant } from './Disclosure.props';

const DISCLOSURE_NATIVE_EASING = Easing.bezier(0.22, 1, 0.36, 1);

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
  keepMounted: _keepMounted = true,
  disableMotion,
  views,
  ...props
}) => {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
  const open = controlledOpen !== undefined ? controlledOpen : uncontrolledOpen;
  const { reduced, tokens } = useComponentMotion(disableMotion);
  const progress = useRef(new Animated.Value(open ? 1 : 0)).current;

  useEffect(() => {
    const target = open ? 1 : 0;
    if (reduced) {
      progress.setValue(target);
      return undefined;
    }
    const animation = Animated.timing(progress, {
      toValue: target,
      duration: tokens.duration.base,
      easing: DISCLOSURE_NATIVE_EASING,
      useNativeDriver: true,
    });
    animation.start();
    return () => {
      animation.stop();
    };
  }, [open, progress, reduced, tokens.duration.base]);

  const toggle = () => {
    if (isDisabled) return;
    const next = !open;
    if (controlledOpen === undefined) {
      setUncontrolledOpen(next);
    }
    onOpenChange?.(next);
  };

  const chevron = (
    <Animated.View
      style={{
        transform: [
          {
            rotate: progress.interpolate({
              inputRange: [0, 1],
              outputRange:
                chevronPosition === 'left'
                  ? ['0deg', '90deg']
                  : ['0deg', '180deg'],
            }),
          },
        ],
      }}
    >
      <View
        width={20}
        height={20}
        alignItems="center"
        justifyContent="center"
        {...views?.chevron}
      >
        <ChevronIcon
          widthHeight={16}
          orientation={chevronPosition === 'left' ? 'right' : 'down'}
        />
      </View>
    </Animated.View>
  );

  return (
    <View
      width="100%"
      overflow="hidden"
      opacity={isDisabled ? 0.55 : 1}
      {...CONTAINER_VARIANTS[variant]}
      {...props}
      {...views?.container}
    >
      <Pressable
        disabled={isDisabled}
        accessibilityRole="button"
        accessibilityLabel={
          ariaLabel ?? (typeof trigger === 'string' ? trigger : undefined)
        }
        accessibilityState={{ expanded: open, disabled: !!isDisabled }}
        onPress={toggle}
        style={{
          minHeight: 44,
          minWidth: 44,
          width: '100%',
          paddingVertical: 10,
          paddingHorizontal: 12,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
        }}
      >
        <Horizontal alignItems="center" gap={8} flex={1}>
          {chevronPosition === 'left' && chevron}
          <View flex={1}>
            {typeof trigger === 'string' || typeof trigger === 'number' ? (
              <Text fontSize={14} fontWeight="500" color="theme-text">
                {trigger}
              </Text>
            ) : (
              trigger
            )}
          </View>
        </Horizontal>
        <Horizontal alignItems="center" gap={8}>
          {meta}
          {chevronPosition === 'right' && chevron}
        </Horizontal>
      </Pressable>

      {open && (
        <View
          paddingHorizontal={12}
          paddingBottom={12}
          paddingTop={4}
          {...views?.panel}
          {...views?.content}
        >
          {children}
        </View>
      )}
    </View>
  );
};
