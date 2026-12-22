/**
 * Browsers give `<button>` their own font, so text inside one ignores the page
 * unless it is told to inherit. React Native has no such rule, and would look
 * for a font that is actually called "inherit".
 */
export const INHERITED_FONT =
  typeof navigator !== 'undefined' && navigator.product === 'ReactNative'
    ? undefined
    : 'inherit';
