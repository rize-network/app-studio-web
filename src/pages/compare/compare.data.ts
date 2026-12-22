/**
 * What the site says about other tools, in one place.
 *
 * Every line about shadcn/ui or Tailwind CSS was read on their own
 * documentation on the date below, with its page in `source`. Sizes come from
 * `registry/comparison/results.json`; a test compares them, so they change
 * when the benchmark is run again and not before.
 */
export const CHECKED_ON = '22 December 2026';

export const sources = {
  shadcnDocs: 'https://ui.shadcn.com/docs',
  shadcnComponents: 'https://ui.shadcn.com/docs/components',
  shadcnInstall: 'https://ui.shadcn.com/docs/installation',
  shadcnManual: 'https://ui.shadcn.com/docs/installation/manual',
  shadcnChangelog: 'https://ui.shadcn.com/docs/changelog',
  tailwindAnimation: 'https://tailwindcss.com/docs/animation',
  tailwindDetection:
    'https://tailwindcss.com/docs/detecting-classes-in-source-files',
  tailwindStyling: 'https://tailwindcss.com/docs/styling-with-utility-classes',
} as const;

export const SHADCN_COMPONENT_COUNT = 66;

export const benchmark = {
  versions:
    'app-studio 0.10.0, @app-studio/components 0.12.3, Tailwind CSS 4.3.5, React 19.2.6',
  settings: {
    title: 'Settings screen',
    parts: 'Card, Select, Switch',
    appStudio: { bytes: 101523, packages: 9 },
    shadcn: { bytes: 108069, packages: 41 },
  },
  signIn: {
    title: 'Sign-in screen',
    parts: 'Card, TextField, Button, Alert',
    appStudio: { bytes: 103055, packages: 9 },
    shadcn: { bytes: 77835, packages: 9 },
  },
  engine: { appStudio: 91790, tailwind: 61731 },
} as const;

export interface ComparisonRow {
  topic: string;
  appStudio: string;
  other: string;
  /** Who this line speaks for. `even` when it depends on what you need. */
  lead: 'app-studio' | 'other' | 'even';
  source?: string;
}

export const shadcnRows = (components: number): ComparisonRow[] => [
  {
    topic: 'React Native',
    appStudio: 'Same imports and props, with a native build for most of it.',
    other: 'The installation guide lists web frameworks only.',
    lead: 'app-studio',
    source: sources.shadcnInstall,
  },
  {
    topic: 'Styling',
    appStudio: 'CSS properties as typed props. A typo fails the type check.',
    other: 'Tailwind CSS class names.',
    lead: 'app-studio',
    source: sources.shadcnManual,
  },
  {
    topic: 'Motion',
    appStudio:
      'Built into the components, on shared tokens. Stops when the visitor prefers reduced motion.',
    other:
      'Animation classes from tw-animate-css. Tailwind’s reduced-motion variants are added class by class.',
    lead: 'app-studio',
    source: sources.shadcnManual,
  },
  {
    topic: 'Pickers and editors',
    appStudio:
      'Color, country, emoji and icon pickers, tag input, drop zone, sortable list, block editor.',
    other: 'None of these in its official component list.',
    lead: 'app-studio',
    source: sources.shadcnComponents,
  },
  {
    topic: 'Building with AI',
    appStudio:
      'Point at an element, an image area or seconds of sound, then compare before applying.',
    other:
      'Chat building blocks: Message, Bubble, Questionnaire, Trace, and AI Elements.',
    lead: 'even',
    source: sources.shadcnChangelog,
  },
  {
    topic: 'Installation',
    appStudio:
      'npm for everything. Twelve components can also be copied as source.',
    other: 'A CLI copies every component into your project.',
    lead: 'even',
    source: sources.shadcnDocs,
  },
  {
    topic: 'Component count',
    appStudio: `${components}, motion primitives included.`,
    other: `${SHADCN_COMPONENT_COUNT}, with Data Table, Code Block and Scroll Area that App Studio lacks.`,
    lead: 'even',
    source: sources.shadcnComponents,
  },
  {
    topic: 'Unstyled primitives',
    appStudio: 'One implementation, styled part by part with views.',
    other: 'A choice of Base UI, Radix or React Aria underneath.',
    lead: 'other',
    source: sources.shadcnChangelog,
  },
];

export const tailwindRows: ComparisonRow[] = [
  {
    topic: 'Where styles live',
    appStudio: 'Props named after CSS: padding, gap, backgroundColor.',
    other: 'Utility classes in a className string.',
    lead: 'even',
    source: sources.tailwindStyling,
  },
  {
    topic: 'Mistakes',
    appStudio: 'paddng={12} fails the type check.',
    other: 'Files are read as plain text. A misspelled class gives no style.',
    lead: 'app-studio',
    source: sources.tailwindDetection,
  },
  {
    topic: 'Values from state',
    appStudio: 'padding={compact ? 8 : 16}, any value, at any time.',
    other: 'Complete class names chosen in code, or a style attribute.',
    lead: 'app-studio',
    source: sources.tailwindDetection,
  },
  {
    topic: 'Motion',
    appStudio:
      'enter, exit, loop, springs and shared layout. Reduced motion is handled.',
    other:
      'Transitions and four looping animations. Reduced motion through motion-safe and motion-reduce.',
    lead: 'app-studio',
    source: sources.tailwindAnimation,
  },
  {
    topic: 'React Native',
    appStudio: 'The same props, mapped to native styles.',
    other: 'Not covered in its styling and installation guides.',
    lead: 'app-studio',
    source: sources.tailwindStyling,
  },
  {
    topic: 'Finished components',
    appStudio: 'Included in the companion package.',
    other: 'Separate projects, such as Headless UI or shadcn/ui.',
    lead: 'app-studio',
    source: sources.tailwindStyling,
  },
  {
    topic: 'Page weight, styling only',
    appStudio: '30 kB of engine for the same settings screen.',
    other: 'Under 1 kB of CSS. It has no runtime.',
    lead: 'other',
  },
  {
    topic: 'Outside React',
    appStudio: 'React and React Native only.',
    other: 'Any HTML, with any framework.',
    lead: 'other',
    source: sources.tailwindStyling,
  },
];

export const kilobytes = (bytes: number) => `${(bytes / 1000).toFixed(1)} kB`;
