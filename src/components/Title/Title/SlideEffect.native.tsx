/**
 * SlideEffect (React Native) — leverages `app-studio`'s `<TextRoller>` for
 * rotating phrases and GPU `enter` transitions for single-phrase reveals, with
 * zero manual `setTimeout` chains and full `useComponentMotion` / reduced-motion parity.
 */

import React, { useMemo } from 'react';
import { Element, Text as DefaultText, TextRoller } from 'app-studio';
import { MotionScope, useComponentMotion } from 'src/design-system/motion';

export interface SlideEffectProps {
  text?: string | string[];
  items?: React.ReactNode[];
  duration?: number;
  interval?: number;
  direction?: 'up' | 'down';
  stagger?: number;
  sequential?: boolean;
  fitWidth?: boolean;
  active?: boolean;
  disableMotion?: boolean;
  textStyle?: any;
  as?: any;
  wordProps?: any;
  backgroundColor?: string;
  textComponent?: any;
  [key: string]: any;
}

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
  ...props
}) => {
  const { reduced } = useComponentMotion(disableMotion);
  const TextComponent = textComponent || DefaultText;
  const { style: customWordStyle, ...restWordProps } = wordProps || {};

  const rollerItems = useMemo(() => {
    const source = items ?? (Array.isArray(text) ? text : null);
    if (!source || source.length === 0) return null;
    return source.map((entry, idx) => (
      <TextComponent key={idx} {...restWordProps} {...customWordStyle}>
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
          {...props}
        />
      </MotionScope>
    );
  }

  const isUp = direction === 'up';
  const getDelay = (index: number) =>
    sequential ? index * (duration + stagger) : index * stagger;

  let globalWordIndex = 0;

  return (
    <MotionScope disableMotion={disableMotion}>
      <Element overflow="hidden" {...props}>
        {lines.map((lineWords, lineIndex) => (
          <Element
            key={`line-${lineIndex}`}
            flexDirection="row"
            flexWrap="wrap"
            alignItems="flex-end"
            justifyContent="center"
          >
            {lineWords.map((word, wordIndex) => {
              const currentGlobalIndex = globalWordIndex++;
              const delay = getDelay(currentGlobalIndex);
              const isLastInLine = wordIndex === lineWords.length - 1;
              return (
                <Element
                  key={`${singleText}-${lineIndex}-${wordIndex}`}
                  enter={
                    reduced
                      ? undefined
                      : {
                          from: { opacity: 0, y: isUp ? 16 : -16 },
                          duration,
                          delay,
                          ease: 'out',
                        }
                  }
                  marginRight={isLastInLine ? 0 : 6}
                >
                  <TextComponent {...restWordProps} {...customWordStyle}>
                    {word}
                  </TextComponent>
                </Element>
              );
            })}
          </Element>
        ))}
      </Element>
    </MotionScope>
  );
};

export default SlideEffect;
