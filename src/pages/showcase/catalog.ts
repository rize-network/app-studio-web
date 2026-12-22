/**
 * The one list of what the library offers. The landing page, the live gallery
 * and the documentation sidebar all read it, so a component has the same name,
 * category and summary everywhere.
 *
 * Keep this file free of component imports: it is loaded on every page. The
 * demo of an entry lives in `./demos`, under the same `name`.
 */
export const showcaseCategories = [
  {
    id: 'Actions',
    summary: 'Buttons, toggles and links, with loading and pressed states.',
  },
  {
    id: 'Forms',
    summary: 'Fields, pickers and uploads that share labels, errors and sizes.',
  },
  {
    id: 'Overlays',
    summary: 'Dialogs, sheets and menus with focus and Escape handled.',
  },
  {
    id: 'Navigation',
    summary: 'Ways to move around, driven by the pointer or the keyboard.',
  },
  {
    id: 'Layout',
    summary: 'Stacks, cards, split panes and full application screens.',
  },
  {
    id: 'Data display',
    summary: 'Charts, tables, media and typography for real content.',
  },
  {
    id: 'Feedback',
    summary: 'Progress, messages, and the states between empty and loaded.',
  },
  {
    id: 'AI & chat',
    summary: 'Composers, context pickers, and before/after review.',
  },
  {
    id: 'Motion',
    summary: 'Entrances, exits and shared layouts from the styling engine.',
  },
] as const;

export type ShowcaseCategory = (typeof showcaseCategories)[number]['id'];

export interface ShowcaseEntry {
  /** Unique, and the key of the demo. */
  name: string;
  category: ShowcaseCategory;
  summary: string;
  /** Page that documents it. */
  href: string;
  /** Extra words people search for. */
  keywords?: string;
  /** The card takes two columns. */
  wide?: boolean;
  /** Has a React Native build: checked against the package entries in a test. */
  native?: boolean;
  /** Added in 1.1. */
  isNew?: boolean;
}

const entry = (
  category: ShowcaseCategory,
  name: string,
  summary: string,
  options: Partial<Omit<ShowcaseEntry, 'name' | 'category' | 'summary'>> = {}
): ShowcaseEntry => ({
  name,
  category,
  summary,
  href: `/docs/${name}`,
  ...options,
});

const native = true;
const wide = true;
const isNew = true;

export const showcaseEntries: ReadonlyArray<ShowcaseEntry> = [
  // Actions
  entry('Actions', 'Button', 'Variants, sizes, icons, loading.', {
    native,
    wide,
    keywords: 'cta submit',
  }),
  entry('Actions', 'Toggle', 'One option, on or off.', { native }),
  entry('Actions', 'ToggleGroup', 'Pick one or several in a row.', {
    native,
    keywords: 'segmented',
  }),
  entry('Actions', 'ShareButton', 'Opens the device share sheet.', { native }),
  entry('Actions', 'Link', 'Internal and external links.', {
    native,
    keywords: 'anchor',
  }),

  // Forms
  entry('Forms', 'TextField', 'Label, hint, error, icons, clear.', {
    native,
    keywords: 'input text',
  }),
  entry('Forms', 'TextArea', 'Several lines, same field props.', { native }),
  entry('Forms', 'Password', 'Show or hide what is typed.', { native }),
  entry('Forms', 'OTPInput', 'One-time codes, with paste.', {
    native,
    keywords: 'pin code verification',
  }),
  entry('Forms', 'Checkbox', 'Checked, unchecked, indeterminate.', { native }),
  entry('Forms', 'Radio', 'One choice in a group.', {
    native,
    keywords: 'radiogroup',
  }),
  entry('Forms', 'Switch', 'A setting that applies at once.', { native }),
  entry('Forms', 'Select', 'One or many from a list.', { native }),
  entry('Forms', 'ComboBox', 'A list you can search.', {
    native,
    keywords: 'autocomplete combobox',
  }),
  entry('Forms', 'Selector', 'A segmented control.', { native }),
  entry('Forms', 'Slider', 'A value in a range.', {
    native,
    keywords: 'range',
  }),
  entry('Forms', 'DatePicker', 'A date field.', { native }),
  entry('Forms', 'CountryPicker', 'Every country, searchable.', { native }),
  entry('Forms', 'ColorPicker', 'Swatches, custom values, recents.', {
    native,
  }),
  entry('Forms', 'ColorInput', 'A color inside a form.', { native }),
  entry('Forms', 'EmojiPicker', 'Search, categories, reactions.', { native }),
  entry('Forms', 'IconPicker', 'Search the whole Lucide set.', { native }),
  entry('Forms', 'TagInput', 'Type, press Enter, get a tag.', { native }),
  entry('Forms', 'Uploader', 'Pick a file, see its preview.', {
    native,
    keywords: 'upload file',
  }),
  entry('Forms', 'DropZone', 'Drop files anywhere on it.', {
    native,
    keywords: 'upload drag',
  }),
  entry('Forms', 'Formik', 'The same fields, bound to Formik.', {
    native,
    keywords: 'form validation',
  }),

  // Overlays
  entry('Overlays', 'Modal', 'A dialog that keeps the focus.', {
    native,
    keywords: 'dialog popup',
  }),
  entry('Overlays', 'Drawer', 'A panel from any edge.', {
    native,
    keywords: 'sheet',
  }),
  entry('Overlays', 'ActionSheet', 'Choices from the bottom edge.', {
    native,
    keywords: 'sheet mobile',
  }),
  entry('Overlays', 'DropdownMenu', 'Actions, submenus, arrow keys.', {
    native,
  }),
  entry('Overlays', 'ContextMenu', 'Right-click or long press.', { native }),
  entry('Overlays', 'Tooltip', 'A short hint on hover or focus.', { native }),
  entry('Overlays', 'HoverCard', 'A richer preview on hover.', { native }),
  entry('Overlays', 'Command', 'A palette to find any action.', {
    wide,
    native,
    keywords: 'cmdk search palette',
  }),

  // Navigation
  entry('Navigation', 'Tabs', 'Views that share one place.', { native }),
  entry('Navigation', 'NavigationMenu', 'Nested items, active state.', {
    native,
  }),
  entry('Navigation', 'Menubar', 'Desktop-style menus.', { native }),
  entry('Navigation', 'Sidebar', 'Collapses to icons.', { native, wide }),
  entry('Navigation', 'Pagination', 'Pages, with a sliding marker.', {
    native,
    wide,
  }),
  entry('Navigation', 'Accordion', 'Sections that open in place.', {
    native,
    keywords: 'collapse disclosure',
  }),
  entry('Navigation', 'Router', 'Shared routes for web and native.', {
    native,
  }),

  // Layout
  entry('Layout', 'Card', 'Header, content, footer.', { native }),
  entry('Layout', 'Resizable', 'Drag, or use the arrow keys.', {
    native,
    wide,
    keywords: 'split panes',
  }),
  entry('Layout', 'DragAndDrop', 'Reorder a list by dragging it.', {
    native,
    keywords: 'sortable reorder',
  }),
  entry('Layout', 'PageHeader', 'A title and its main action.', {
    native,
    wide,
  }),
  entry('Layout', 'PageLayout', 'Pinned header and footer.', { native, wide }),
  entry('Layout', 'Horizontal', 'Children in a row.', { native }),
  entry('Layout', 'Vertical', 'Children in a column.', { native }),
  entry('Layout', 'Center', 'Centered both ways.', { native }),
  entry('Layout', 'AspectRatio', 'A box that keeps its ratio.', { native }),
  entry('Layout', 'Separator', 'A line, with or without a label.', {
    native,
    keywords: 'divider',
  }),
  entry('Layout', 'KeyboardAvoidingView', 'Fields stay above the keyboard.', {
    native,
  }),
  entry('Layout', 'SplashScreen', 'The first screen of an app.', { native }),

  // Data display
  entry('Data display', 'Chart', 'Bar, line, area, pie, donut.', {
    native,
    wide,
    keywords: 'graph dataviz',
  }),
  entry('Data display', 'Table', 'Rows, captions, custom cells.', {
    native,
    wide,
  }),
  entry('Data display', 'Avatar', 'A picture, or initials.', { native }),
  entry('Data display', 'Badge', 'A status in one or two words.', { native }),
  entry('Data display', 'Carousel', 'Slides, arrows, autoplay.', { native }),
  entry('Data display', 'Markdown', 'Rendered while it streams.', { native }),
  entry('Data display', 'Icon', 'Lucide icons as props.', { native }),
  entry('Data display', 'File', 'File icons in your colors.', { native }),
  entry('Data display', 'Text', 'Typed typography and tokens.', { native }),
  entry('Data display', 'StatusIndicator', 'Online, busy, or in trouble.', {
    native,
  }),

  // Feedback
  entry('Feedback', 'Toast', 'Stacks, slides in, goes away.', {
    native,
    keywords: 'notification snackbar',
  }),
  entry('Feedback', 'Alert', 'A message that stays.', { native }),
  entry('Feedback', 'Message', 'An application-wide message.', { native }),
  entry('Feedback', 'ProgressBar', 'Linear or circular.', { native }),
  entry('Feedback', 'Loader', 'Three spinners, one API.', {
    native,
    keywords: 'spinner',
  }),
  entry('Feedback', 'DataState', 'Loading, empty, error, data.', {
    native,
    wide,
  }),
  entry('Feedback', 'StatePanel', 'What to say when there is nothing.', {
    native,
    keywords: 'empty state',
  }),
  entry('Feedback', 'CookieConsent', 'Ask before you track.', { native }),

  // AI & chat
  entry(
    'AI & chat',
    'ChatComposer',
    'Files, voice, and @ to point at things.',
    {
      native,
      wide,
      isNew,
      keywords: 'prompt input',
    }
  ),
  entry('AI & chat', 'BeforeAfterCompare', 'Review what the AI changed.', {
    wide,
    isNew,
    keywords: 'diff revision compare',
  }),
  entry('AI & chat', 'RegionMaskSelector', 'Draw the part to change.', {
    isNew,
    keywords: 'inpaint image lasso brush',
  }),
  entry('AI & chat', 'ContextSelector', 'Click an element to talk about it.', {
    isNew,
    keywords: 'select inspect',
  }),
  entry('AI & chat', 'ContextPicker', 'The @ menu, on its own.', {
    isNew,
    keywords: 'mention',
  }),
  entry('AI & chat', 'MediaRangeSelector', 'Pick seconds of sound or video.', {
    isNew,
    wide,
    keywords: 'waveform audio trim',
  }),
  entry('AI & chat', 'EditComponent', 'A toolbar on the selected element.', {
    isNew,
  }),
  entry('AI & chat', 'ChatInput', 'Prompt field with examples.', {
    native,
    wide,
    href: '/docs/ChatInput',
  }),
  entry('AI & chat', 'ChatWidget', 'A whole conversation panel.', {
    native,
    wide,
  }),
  entry('AI & chat', 'AttachmentGroup', 'Files waiting to be sent.', {
    native,
  }),
  entry('AI & chat', 'AudioInput', 'Record, listen, send.', { native }),
  entry('AI & chat', 'BlockEditor', 'Blocks in, Markdown out.', {
    native,
    wide,
    keywords: 'rich text editor',
  }),

  // Motion
  entry('Motion', 'SharedLayout', 'One marker that travels.', {
    native,
    wide,
    href: '/docs/animation#shared-layout',
    keywords: 'flip layout',
  }),
  entry('Motion', 'Presence', 'Exit animations that finish.', {
    native,
    href: '/docs/animation#presence',
    keywords: 'exit unmount',
  }),
  entry('Motion', 'Stagger', 'Children arrive one by one.', {
    native,
    href: '/docs/animation#stagger-and-reveal',
  }),
  entry('Motion', 'Typewriter', 'Text that types itself.', {
    native,
    href: '/docs/animation#animated-text',
  }),
  entry('Motion', 'TextRoller', 'Words that roll into place.', {
    native,
    href: '/docs/animation#animated-text',
  }),
  entry('Motion', 'CountUp', 'Numbers that count.', {
    native,
    href: '/docs/animation#animated-text',
  }),
  entry('Motion', 'Draw', 'SVG paths drawn on screen.', {
    native,
    href: '/docs/animation#draw',
    keywords: 'svg stroke',
  }),
  entry('Motion', 'Title', 'Headlines with highlights.', { native }),
  entry('Motion', 'Background', 'Aurora, meteors, ripples, grid.', {
    native,
    wide,
  }),
  entry('Motion', 'Gradient', 'Linear, radial, conic, animated.', { native }),
];

export const findShowcaseEntry = (name: string) =>
  showcaseEntries.find((item) => item.name === name);

export function filterShowcase(query: string, category = 'All') {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return showcaseEntries.filter((item) => {
    if (category !== 'All' && item.category !== category) return false;
    const text = `${item.name} ${item.category} ${item.summary} ${
      item.keywords ?? ''
    }`.toLowerCase();
    return words.every((word) => text.includes(word));
  });
}
