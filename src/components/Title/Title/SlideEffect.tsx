import React, { useMemo } from 'react';
import { Element, Text as DefaultText, TextRoller } from 'app-studio';
import { MotionScope, useComponentMotion } from 'src/design-system/motion';

// Defines the properties accepted by the SlideEffect component.
export interface SlideEffectProps {
  // The text content (or array of rotating phrases) to be displayed and animated.
  text?: string | string[];
  // Optional array of rotating items rendered through `<TextRoller>`.
  items?: React.ReactNode[];
  // The duration of the slide animation in milliseconds. Optional, defaults to 500ms.
  duration?: number;
  // Interval between items when rolling multiple items. Optional, defaults to 2400ms.
  interval?: number;
  // The direction of the slide animation, either 'up' or 'down'. Optional, defaults to 'up'.
  direction?: 'up' | 'down';
  // The delay between each word's animation start, creating a staggered effect. Optional, defaults to 50ms.
  stagger?: number;
  // Determines if words animate sequentially (one after another) or in parallel with staggered delays. Optional, defaults to false.
  sequential?: boolean;
  // Smoothly morph roller width to match the currently visible item (natural inline spacing). Defaults to true.
  fitWidth?: boolean;
  // Pause/resume rolling when multiple items are shown. Defaults to true.
  active?: boolean;
  // Disables slide/roll animation and renders final text immediately when true.
  disableMotion?: boolean;
  // Custom CSS properties to apply to the overall text container. Optional.
  textStyle?: React.CSSProperties;
  // The HTML element type to use for the main container. Optional, defaults to 'span'.
  as?: React.ElementType;
  // Additional props to pass to each individual word component. Optional.
  wordProps?: any;
  // A background color property for the text container. Optional.
  backgroundColor?: string;
  // An optional custom React component to render each word, defaulting to `DefaultText`.
  textComponent?: any;
  // Allows for any additional, unspecified properties to be passed down to the root element.
  [key: string]: any;
}

const SLIDE_MASK_STYLE: React.CSSProperties = {
  maskImage:
    'linear-gradient(180deg, transparent 0%, #000 10%, #000 90%, transparent 100%)',
  WebkitMaskImage:
    'linear-gradient(180deg, transparent 0%, #000 10%, #000 90%, transparent 100%)',
};

// The main SlideEffect functional component — leverages `<TextRoller>` for rotating
// lists and zero-timer GPU `enter` transitions for single-phrase reveals.
export const SlideEffect: React.FC<SlideEffectProps> = ({
  text = '',
  items,
  duration = 500,
  interval = 2400,
  direction = 'up',
  stagger = 50,
  sequential = false,
  fitWidth = true,
  active = true,
  disableMotion = false,
  textStyle,
  as: _as,
  wordProps,
  textComponent,
  style,
  ...props
}) => {
  const { reduced } = useComponentMotion(disableMotion);
  const TextComponent = textComponent || DefaultText;
  const { style: customWordStyle, ...restWordProps } = wordProps || {};

  // Multi-item rotation: delegate directly to `app-studio`'s GPU `<TextRoller>`
  // with `fitWidth`, vertical feathering mask, and automatic reduced-motion / offscreen pause.
  const rollerItems = useMemo(() => {
    const source = items ?? (Array.isArray(text) ? text : null);
    if (!source || source.length === 0) return null;
    return source.map((entry, idx) => (
      <TextComponent
        key={idx}
        as="span"
        display="inline-block"
        {...restWordProps}
        style={customWordStyle}
      >
        {entry}
      </TextComponent>
    ));
  }, [items, text, TextComponent, restWordProps, customWordStyle]);

  const singleText = Array.isArray(text) ? text[0] ?? '' : text;

  const lines = useMemo(() => {
    const rawLines = String(singleText).split('|');
    return rawLines.map((line) =>
      line
        .trim()
        .split(/\s+/)
        .filter((w) => w.length > 0)
    );
  }, [singleText]);

  if (rollerItems && rollerItems.length > 1) {
    return (
      <MotionScope disableMotion={disableMotion}>
        <TextRoller
          items={rollerItems}
          interval={interval}
          duration={duration}
          ease="out"
          fitWidth={fitWidth}
          active={active && !reduced}
          style={{ ...textStyle, ...style }}
          {...props}
        />
      </MotionScope>
    );
  }

  const isUp = direction === 'up';
  const getDelay = (index: number) =>
    sequential ? index * (duration + stagger) : index * stagger;

  const containerStyle: React.CSSProperties = {
    display: 'inline-block',
    position: 'relative',
    verticalAlign: 'bottom',
    overflow: 'hidden',
    whiteSpace: 'nowrap',
    ...(reduced ? {} : SLIDE_MASK_STYLE),
    ...textStyle,
    ...style,
  };

  let globalWordIndex = 0;

  return (
    <MotionScope disableMotion={disableMotion}>
      <Element as="span" style={containerStyle} {...props}>
        <span
          style={{
            display: 'inline-flex',
            flexDirection: 'column',
            alignItems: 'center',
          }}
        >
          {lines.map((lineWords, lineIndex) => (
            <span
              key={`line-${lineIndex}`}
              style={{ display: 'block', whiteSpace: 'nowrap' }}
            >
              {lineWords.map((word, wordIndex) => {
                const currentGlobalIndex = globalWordIndex++;
                const delay = getDelay(currentGlobalIndex);
                const isLastInLine = wordIndex === lineWords.length - 1;
                return (
                  <TextComponent
                    key={`${singleText}-${lineIndex}-${wordIndex}`}
                    as="span"
                    display="inline-block"
                    marginRight={isLastInLine ? 0 : '0.25em'}
                    enter={
                      reduced
                        ? undefined
                        : {
                            from: {
                              opacity: 0,
                              y: isUp ? '100%' : '-100%',
                            },
                            duration,
                            delay,
                            ease: 'out',
                          }
                    }
                    {...restWordProps}
                    style={customWordStyle}
                  >
                    {word}
                  </TextComponent>
                );
              })}
            </span>
          ))}
        </span>
      </Element>
    </MotionScope>
  );
};

export default SlideEffect;
