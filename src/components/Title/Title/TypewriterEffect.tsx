import React from 'react';
import { Typewriter } from 'app-studio';
import { MotionScope } from 'src/design-system/motion';

// Defines the shape of properties accepted by the TypewriterEffect component.
export interface TypewriterEffectProps {
  // The text or array of texts to be displayed with the typewriter effect.
  text: string | string[];
  // Optional speed in milliseconds for typing each character. Defaults to 50ms.
  typingSpeed?: number;
  // Optional pause time in milliseconds between typing different lines of text. Defaults to 500ms.
  pauseTime?: number;
  // Optional callback function to be executed once all text has been typed.
  onComplete?: () => void;
  // Optional boolean to control the visibility of the blinking cursor. Defaults to true.
  showCursor?: boolean;
  // Optional color for the blinking cursor. Defaults to 'currentColor'.
  cursorColor?: string;
  // Optional inline CSS styles to be applied to the displayed text.
  textStyle?: React.CSSProperties;
  // Optional HTML element type to render the text as (e.g., 'span', 'p', 'h1').
  as?: React.ElementType;
  // Optional custom React component (kept for backwards compatibility).
  textComponent?: any;
  // Reserve full final text space via invisible ghost layer to guarantee CLS = 0. Defaults to true.
  reserveSpace?: boolean;
  // Typing mode when `text` is an array of strings ('paragraphs' | 'cycle').
  mode?: 'paragraphs' | 'cycle';
  // Loop typing continuously.
  loop?: boolean;
  // Pause/resume typing. Automatically pauses on hidden tabs and MotionProvider pause.
  active?: boolean;
  // Disables typing animation and immediately shows final text when true.
  disableMotion?: boolean;
  // Allows the component to accept any additional props that will be spread onto the root element.
  [key: string]: any;
}

// The main TypewriterEffect functional component powered by app-studio's `<Typewriter>` primitive.
export const TypewriterEffect: React.FC<TypewriterEffectProps> = ({
  text,
  typingSpeed = 50,
  pauseTime = 500,
  onComplete,
  showCursor = true,
  cursorColor = 'currentColor',
  textStyle,
  textComponent: _textComponent,
  as = 'span',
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
        as={as as any}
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
        style={{
          display: 'inline-block',
          verticalAlign: 'baseline',
          // The ghost omits the 2px cursor and its 2px left margin.
          paddingInlineEnd: showCursor && reserveSpace ? 4 : undefined,
          ...textStyle,
          ...style,
        }}
        {...props}
      />
    </MotionScope>
  );
};

export default TypewriterEffect;
