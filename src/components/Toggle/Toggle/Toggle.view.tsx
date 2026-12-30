import React, { useCallback, useMemo } from 'react';
import { ViewProps, Center, useTheme } from 'app-studio';
import { ToggleViewProps } from './Toggle.props';
import { ToggleShapes, getToggleVariants } from './Toggle.style';
import {
  INTERACTIVE_PROPERTIES,
  useComponentMotion,
} from 'src/design-system/motion';
import { INHERITED_FONT } from 'src/design-system/inheritFont';

interface Props extends ToggleViewProps {
  views?: {
    container?: ViewProps;
  };
}

/** The tone of the toggle, lighter: it follows the theme and any color given. */
const tint = (tone: string, percent: number) =>
  `color-mix(in srgb, ${tone} ${percent}%, transparent)`;

const ToggleView: React.FC<Props> = React.memo(
  ({
    children,
    shape = 'rounded',
    variant = 'ghost',
    isHovered,
    setIsHovered,
    isDisabled,
    isToggle,
    setIsToggled,
    onToggle,
    views,
    backgroundColor, // primary candidate for main color
    color, // 2nd candidate for main color
    themeMode: elementMode,
    ...props
  }) => {
    const { reduced, transition } = useComponentMotion();
    /* theme helpers */
    const { getColor, themeMode } = useTheme();
    const mode = elementMode ?? themeMode;

    /* MAIN COLOR – determines the entire palette */
    const mainColorKey = (backgroundColor ??
      color ??
      'theme-primary') as string;
    const mainTone = getColor(isDisabled ? 'theme-disabled' : mainColorKey, {
      themeMode: mode,
    });

    /* variant palette (memoized to avoid recreation on every render) */
    const palette = useMemo(
      () => getToggleVariants(mainTone, mode === 'light'),
      [mainTone, mode]
    );

    const base = palette[variant];

    const isActive = !!isToggle;

    const handleHover = useCallback(() => setIsHovered(true), [setIsHovered]);

    const handleToggle = useCallback(() => {
      if (isDisabled) return;
      setIsToggled(!isActive);
      onToggle?.(!isActive);
    }, [isActive, isDisabled, setIsToggled, onToggle]);

    return (
      <Center
        as="button"
        type="button"
        aria-pressed={isActive}
        disabled={isDisabled || undefined}
        fontFamily={INHERITED_FONT}
        fontSize="inherit"
        position="relative"
        data-state={isActive ? 'on' : 'off'}
        padding={shape === 'pill' ? '8px 12px' : '8px'}
        width="fit-content"
        cursor={isDisabled ? 'not-allowed' : 'pointer'}
        borderRadius={ToggleShapes[shape]}
        interactive={isDisabled || reduced ? undefined : 'press'}
        onClick={handleToggle}
        onMouseEnter={handleHover}
        onMouseLeave={() => setIsHovered(false)}
        /* Apply base variant styles */
        {...base}
        transition={transition('fast')}
        style={{ transitionProperty: INTERACTIVE_PROPERTIES }}
        /* Override with active state if toggled */
        {...(isActive && {
          ...(variant === 'link'
            ? {
                backgroundColor: 'transparent',
              }
            : {
                backgroundColor: tint(mainTone, 10),
                borderWidth: 1,
                borderStyle: 'solid',
                borderColor: tint(mainTone, 28),
              }),
          color: mainTone,
        })}
        _focusVisible={{
          outline: '2px solid theme-primary',
          outlineOffset: 2,
        }}
        {...props}
        {...views?.container}
      >
        {children}
      </Center>
    );
  }
);
export default ToggleView;
