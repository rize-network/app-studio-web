/**
 * TypewriterEffect (React Native) — powered by `app-studio`'s `<Typewriter>`
 * primitive for full parity with web (reduced-motion support, auto-pause,
 * `|` line-break support, and zero manual timer state machines).
 */

import React from 'react';
import { Typewriter } from 'app-studio';
import { MotionScope } from 'src/design-system/motion';

export interface TypewriterEffectProps {
  text: string | string[];
  typingSpeed?: number;
  pauseTime?: number;
  onComplete?: () => void;
  showCursor?: boolean;
  cursorColor?: string;
  textStyle?: any;
  as?: any;
  textComponent?: any;
  reserveSpace?: boolean;
  mode?: 'paragraphs' | 'cycle';
  loop?: boolean;
  active?: boolean;
  disableMotion?: boolean;
  [key: string]: any;
}

export const TypewriterEffect: React.FC<TypewriterEffectProps> = ({
  text,
  typingSpeed = 50,
  pauseTime = 500,
  onComplete,
  showCursor = true,
  cursorColor = 'currentColor',
  textStyle,
  textComponent: _textComponent,
  as: _as,
  reserveSpace = true,
  mode,
  loop,
  active = true,
  disableMotion = false,
  style,
  ...props
}) => {
  return (
    <MotionScope disableMotion={disableMotion}>
      <Typewriter
        text={text}
        mode={mode}
        typingSpeed={typingSpeed}
        pauseTime={pauseTime}
        onComplete={onComplete}
        showCursor={showCursor}
        cursorColor={cursorColor}
        reserveSpace={reserveSpace}
        lineBreakChar="|"
        loop={loop}
        active={active}
        style={textStyle ? [textStyle, style] : style}
        {...props}
      />
    </MotionScope>
  );
};

export default TypewriterEffect;
