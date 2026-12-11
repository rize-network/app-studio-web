import React from 'react';
import { Element, useInView, Text as DefaultText } from 'app-studio';
import type { KeyframesConfig } from 'app-studio';
import { TitleProps } from './Title.props';
import { useTitleState } from './Title.state';
import {
  HighlightStyles,
  ResponsiveTypography,
  TitleSizes,
} from './Title.style';
import TypewriterEffect from './TypewriterEffect';
import SlideEffect from './SlideEffect';
import { MotionScope, useComponentMotion } from 'src/design-system/motion';
// Defines a utility function to escape special characters in a string, ensuring it can be safely used within a regular expression without unintended behavior.
function escapeRegExp(string: string): string {
  // Replaces all special regex characters (e.g., '.', '*', '+', '?') with their escaped versions using a global regular expression.
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
// A utility function that processes a string to replace '|' characters with HTML `<br />` tags, effectively creating line breaks in the rendered text.
const renderWithLineBreaks = (text: string) => {
  // Checks if the input `text` is undefined, null, or not a string; if so, it returns the input as-is to prevent errors.
  if (!text || typeof text !== 'string') return text;
  // Splits the input `text` into an array of substrings wherever a '|' character is encountered.
  const parts = text.split('|');
  // If the `text` does not contain any '|' characters (resulting in a single part), it returns the original text directly.
  if (parts.length === 1) return text;
  // Maps over the array of text `parts`, rendering each part and inserting a `<br />` element between them, unless it's the last part.
  return parts.map((part, index) => (
    <React.Fragment key={index}>
      {part}
      {index < parts.length - 1 && <br />}
    </React.Fragment>
  ));
};
// Defines the main `TitleView` functional component, responsible for rendering the title with various styling, highlighting, and animation capabilities based on its `TitleProps`.
const TitleView: React.FC<TitleProps> = ({
  children,
  highlightText,
  highlightStyle = 'solid',
  highlightColor = 'theme-primary',
  highlightSecondaryColor,
  size = 'lg',
  views,
  highlightKeyframes,
  keyframes,
  animationLoop = 1,
  highlightAnimationLoop = 1,
  highlightTypewriter: propHighlightTypewriter = false,
  highlightTypewriterDuration = 3000,
  highlightSlide: propHighlightSlide = false,
  highlightSlideDuration = 500,
  highlightSlideStagger = 50,
  highlightSlideSequential = true,
  // `centered` and `level` were declared on TitleProps but never read here, so
  // both were silently inert: every Title rendered left-aligned as an <h1>.
  centered = false,
  level = 1,
  themeMode: _elementMode,
  responsive: _responsive,
  alternateHighlightText: _alternateHighlightText,
  alternateAnimation: _alternateAnimation,
  alternateDuration: _alternateDuration,
  disableMotion = false,
  _isInView,
  ...props
}) => {
  // Initializes `useInView` hook to detect whether the `Element` component is currently visible in the viewport, providing a `ref` for observation and an `inView` boolean state.
  const { ref, inView } = useInView();
  const { reduced, active: motionActive } = useComponentMotion(disableMotion);
  // Destructures various state variables from the `useTitleState` hook, managing the dynamic text, active highlight targets, and animation flags (typewriter, slide effects) based on props and internal logic.
  const {
    finalDisplayedText,
    activeHighlightTarget,
    highlightTypewriter,
    highlightSlide,
    highlightSlideDuration: stateHighlightSlideDuration,
    highlightSlideStagger: stateHighlightSlideStagger,
    highlightSlideSequential: stateHighlightSlideSequential,
    useTextRollerForAlternate,
  } = useTitleState({
    children,
    highlightText,
    _isInView: inView,
    highlightTypewriter: propHighlightTypewriter,
    highlightTypewriterDuration,
    highlightSlide: propHighlightSlide,
    highlightSlideDuration,
    highlightSlideStagger,
    highlightSlideSequential,
    alternateHighlightText: _alternateHighlightText,
    alternateAnimation: _alternateAnimation,
    alternateDuration: _alternateDuration,
    disableMotion,
    ...props,
  });
  // Determines the appropriate font size for the title by mapping the `size` prop (e.g., 'lg', 'xl') to predefined values from `TitleSizes`.
  const fontSize = TitleSizes[size];
  // Defines a constant object `baseTextStyles` containing foundational CSS properties like `fontFamily`, `fontWeight`, and `letterSpacing` to be applied to the title text.
  const baseTextStyles = {
    fontFamily: 'Mulish, Inter, Geist, system-ui, sans-serif',
    fontWeight: size === 'xl' ? 700 : 600,
    letterSpacing: size === 'xl' ? '-1.5px' : '-0.01em',
  };
  // Generates dynamic styling properties for highlighted text by invoking a function from `HighlightStyles` based on the specified `highlightStyle`, `highlightColor`, and `highlightSecondaryColor`.
  const highlightProps = HighlightStyles[highlightStyle](
    highlightColor,
    highlightSecondaryColor
  );
  // A helper function that applies the v1 `iterations` count to a keyframe config ('infinite' or a number).
  const applyAnimationLoop = (
    config: KeyframesConfig | undefined,
    loopControl: number | 'infinite'
  ): KeyframesConfig | undefined =>
    config ? { ...config, iterations: loopControl } : config;

  const controlledKeyframes = reduced
    ? undefined
    : applyAnimationLoop(keyframes, animationLoop);
  const controlledHighlightKeyframes = reduced
    ? undefined
    : Array.isArray(highlightKeyframes)
    ? highlightKeyframes.map((config) =>
        applyAnimationLoop(config, highlightAnimationLoop)
      )
    : applyAnimationLoop(highlightKeyframes, highlightAnimationLoop);
  const getHighlightKeyframes = (content: string) => {
    if (!Array.isArray(controlledHighlightKeyframes)) {
      return controlledHighlightKeyframes;
    }
    const index = Array.isArray(activeHighlightTarget)
      ? activeHighlightTarget.findIndex(
          (target) => String(target).toLowerCase() === content.toLowerCase()
        )
      : 0;
    return (
      controlledHighlightKeyframes[index] ?? controlledHighlightKeyframes[0]
    );
  };

  const text =
    typeof finalDisplayedText === 'string'
      ? finalDisplayedText
      : typeof children === 'string'
      ? children
      : '';
  // Aggregates all properties for the main container `Element`, including the `ref` for `useInView`, animation controls, semantic HTML tag (`as`), font sizing, responsive typography, and base text styles.
  const containerProps = {
    ref,
    keyframes: inView && !reduced ? controlledKeyframes : undefined,
    as: `h${level}` as 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6',
    fontSize,
    ...(centered ? { textAlign: 'center' as const } : {}),
    ...(_responsive ? ResponsiveTypography[size] : {}),
    ...baseTextStyles,
  };
  // A function that conditionally renders the content with a specific highlight effect (Typewriter or Slide) if active, or falls back to regular rendering with line breaks.
  const renderHighlightedContent = (content: string) => {
    // Under reduced motion, never hide text at opacity 0 — render final content immediately.
    if (!inView && !reduced && (highlightTypewriter || highlightSlide)) {
      return <span style={{ opacity: 0 }}>{content}</span>;
    }
    // Renders the content using the `TypewriterEffect` component backed by `app-studio`'s `<Typewriter>`.
    if (highlightTypewriter) {
      const { loop: _highlightLoop, ...typewriterHighlightProps } =
        highlightProps;
      return (
        <TypewriterEffect
          text={content}
          typingSpeed={Math.max(
            30,
            highlightTypewriterDuration / Math.max(1, content.length * 10)
          )}
          cursorColor="currentColor"
          reserveSpace={true}
          active={inView && motionActive}
          disableMotion={disableMotion}
          {...typewriterHighlightProps}
        />
      );
    }
    // Renders the content using the `SlideEffect` component backed by `app-studio`'s `<TextRoller>` / GPU transitions.
    if (highlightSlide) {
      return (
        <SlideEffect
          text={content}
          items={
            useTextRollerForAlternate && _alternateHighlightText
              ? _alternateHighlightText
              : undefined
          }
          interval={_alternateDuration ?? 3000}
          duration={stateHighlightSlideDuration}
          stagger={stateHighlightSlideStagger}
          sequential={stateHighlightSlideSequential}
          direction="up"
          fitWidth={true}
          active={inView && motionActive}
          disableMotion={disableMotion}
          wordProps={highlightProps}
        />
      );
    }
    // If no specific highlight animation (typewriter or slide) is active, it renders the content using the `renderWithLineBreaks` utility.
    return renderWithLineBreaks(content);
  };
  // This block handles the rendering logic when a specific `activeHighlightTarget` is present, splitting the main text to highlight only the matching portions.
  if (typeof text === 'string' && activeHighlightTarget) {
    // Constructs a regular expression `pattern` to find the `activeHighlightTarget` within the text, safely escaping special characters and handling both single and array-based targets.
    const pattern = Array.isArray(activeHighlightTarget)
      ? new RegExp(
          `(${activeHighlightTarget
            .map((t) => escapeRegExp(String(t)))
            .join('|')})`,
          'gi'
        )
      : new RegExp(`(${escapeRegExp(String(activeHighlightTarget))})`, 'gi');
    // Initializes an array `parts` that will store segmented portions of the text, some marked for highlighting and others as plain text.
    const parts: Array<string | { highlight: boolean; text: string }> = [];
    // Keeps track of the index in the original text where the last processed segment ended, ensuring correct text partitioning.
    let lastIndex = 0;
    // Declares a variable `match` to store the result of each regular expression execution, which will be `null` if no match is found.
    let match: RegExpExecArray | null;
    // Iterates through the `text` using the defined `pattern` to find all occurrences of the `activeHighlightTarget`.
    while ((match = pattern.exec(text))) {
      // If there's unhighlighted text between the `lastIndex` and the current match's starting `index`, that segment is added to the `parts` array.
      if (match.index > lastIndex)
        parts.push(text.substring(lastIndex, match.index));
      // Adds the currently matched text (the highlight target) to the `parts` array, explicitly marking it for highlighting.
      parts.push({ highlight: true, text: match[0] });
      // Updates `lastIndex` to the end of the current match, preparing for the next iteration of text parsing.
      lastIndex = match.index + match[0].length;
    }
    // After the loop, if any text remains after the last match, it is added as a final plain text segment to the `parts` array.
    if (lastIndex < text.length) parts.push(text.substring(lastIndex));
    return (
      <MotionScope disableMotion={disableMotion}>
        <Element {...containerProps} {...views?.container} {...props}>
          {parts.map((part, idx) =>
            typeof part === 'string' ? (
              <DefaultText
                key={`text-${idx}`}
                as="span"
                display="inline"
                {...views?.text}
              >
                {renderWithLineBreaks(part)}
              </DefaultText>
            ) : (
              <DefaultText
                key={`highlight-${idx}`}
                as="span"
                display="inline"
                keyframes={
                  inView && !reduced
                    ? getHighlightKeyframes(part.text)
                    : undefined
                }
                {...(!highlightSlide ? highlightProps : {})}
                {...views?.highlight}
              >
                {renderHighlightedContent(part.text)}
              </DefaultText>
            )
          )}
        </Element>
      </MotionScope>
    );
  }
  if (highlightStyle && !activeHighlightTarget) {
    return (
      <MotionScope disableMotion={disableMotion}>
        <Element {...containerProps} {...props} {...views?.container}>
          <DefaultText
            as="span"
            display="inline"
            keyframes={
              inView && !reduced ? getHighlightKeyframes(text) : undefined
            }
            {...(!highlightSlide ? highlightProps : {})}
            {...views?.highlight}
          >
            {renderHighlightedContent(text)}
          </DefaultText>
        </Element>
      </MotionScope>
    );
  }
  return (
    <MotionScope disableMotion={disableMotion}>
      <DefaultText
        {...containerProps}
        {...props}
        {...views?.container}
        {...views?.text}
      >
        {renderWithLineBreaks(text)}
      </DefaultText>
    </MotionScope>
  );
};
export default TitleView;
