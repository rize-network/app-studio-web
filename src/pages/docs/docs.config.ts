import { componentList } from 'src/configs/componentList';
import { showcaseCategories, showcaseEntries } from '../showcase/catalog';
import referenceNames from './component-reference-names.json';

export const guidePages = [
  {
    slug: 'overview',
    title: 'Introduction',
    section: 'Getting started',
    description:
      'What App Studio is made of, what its code looks like, and where to start.',
  },
  {
    slug: 'installation',
    title: 'Installation',
    section: 'Getting started',
    description:
      'Install the packages, check peer dependencies, and configure your app.',
    alias: 'GettingStarted',
  },
  {
    slug: 'quick-start',
    title: 'Quick start',
    section: 'Getting started',
    description:
      'Build a working interface with providers and controlled components.',
  },
  {
    slug: 'migrate',
    title: 'From Tailwind or shadcn/ui',
    section: 'Getting started',
    description:
      'What each Tailwind class and each shadcn/ui component becomes in App Studio.',
  },
  {
    slug: 'react-native',
    title: 'React Native',
    section: 'Getting started',
    description: 'Set up native builds and understand platform differences.',
  },
  {
    slug: 'core',
    title: 'The styling engine',
    section: 'Foundations',
    description:
      'Learn layout primitives, style props, and how the packages fit together.',
    alias: 'AppStudio',
  },
  {
    slug: 'styling',
    title: 'Styling & composition',
    section: 'Foundations',
    description:
      'Style components, choose variants, and customize internal views.',
  },
  {
    slug: 'providers',
    title: 'Providers',
    section: 'Foundations',
    description:
      'Configure shared theme and responsive contexts, with optional providers when needed.',
  },
  {
    slug: 'theming',
    title: 'Colors & theming',
    section: 'Foundations',
    description:
      'Connect your brand, semantic tokens, and light and dark palettes.',
  },
  {
    slug: 'responsive',
    title: 'Responsive layouts',
    section: 'Foundations',
    description:
      'Give a prop one value per screen size, or change several for a device.',
  },
  {
    slug: 'animation',
    title: 'Motion',
    section: 'Foundations',
    description:
      'Entrances, exits, springs, shared layouts and animated text, with reduced motion handled.',
  },
  {
    slug: 'hooks',
    title: 'Hooks',
    section: 'Guides',
    description:
      'Read theme, responsive, hover, and window state from React components.',
  },
  {
    slug: 'forms',
    title: 'Forms & validation',
    section: 'Guides',
    description:
      'Control field values and connect Formik with explicit validation.',
  },
  {
    slug: 'accessibility',
    title: 'Accessibility',
    section: 'Guides',
    description:
      'Build labeled, keyboard-friendly interfaces and test real interactions.',
  },
  {
    slug: 'ai-assistants',
    title: 'AI & coding assistants',
    section: 'Guides',
    description:
      'Use the Markdown documentation, API references, and source examples with your coding assistant.',
  },
  {
    slug: 'registry-guide',
    title: 'Component registries',
    section: 'Guides',
    description: 'Install, customize, and publish App Studio components.',
  },
  {
    slug: 'performance',
    title: 'Performance benchmarks',
    section: 'Guides',
    description: 'Read and reproduce the App Studio component benchmarks.',
  },
  {
    slug: 'troubleshooting',
    title: 'Troubleshooting',
    section: 'Guides',
    description:
      'Resolve missing colors, peer dependency errors, and platform issues.',
  },
];

export const normalizeDocName = (value: string) =>
  value.replace(/[^a-z0-9]/gi, '').toLowerCase();
export function findGuide(name = 'overview') {
  return guidePages.find(
    (guide) =>
      normalizeDocName(guide.slug) === normalizeDocName(name || 'overview') ||
      Boolean(
        guide.alias && normalizeDocName(guide.alias) === normalizeDocName(name)
      )
  );
}

const referenceAliases: Record<string, string> = {
  Chat: 'ChatInput',
  Upload: 'Uploader',
};
export function componentReference(name: string) {
  const reference = referenceNames.find(
    (item) =>
      normalizeDocName(item) ===
      normalizeDocName(referenceAliases[name] || name)
  );
  return reference && '/docs/' + reference;
}

/** The families of the gallery, in the same order. */
export const componentCategories = showcaseCategories.map(({ id }) => id);

export interface DocumentationComponent {
  name: string;
  /** Page that documents it: a reference, or a section of the motion guide. */
  path: string;
  category: string;
  /** Older page that shows more variants of the component. */
  examplePath?: string;
}
const examplePaths = new Map(
  componentList
    .filter((item) => item.category !== 'Hidden')
    .map((item) => [componentReference(item.name), item.path])
);
const document = (
  name: string,
  path: string,
  category: string
): DocumentationComponent => ({
  name,
  path,
  category,
  examplePath: examplePaths.get(path),
});
/**
 * Everything in the gallery, then the few helpers that have a reference but
 * nothing to show on their own.
 */
export const documentationComponents: DocumentationComponent[] = [
  ...showcaseEntries.map((entry) =>
    document(entry.name, entry.href, entry.category)
  ),
  ...referenceNames
    .filter(
      (name) => !showcaseEntries.some((entry) => entry.href === `/docs/${name}`)
    )
    .map((name) => document(name, `/docs/${name}`, 'Forms')),
];
/** In the order of the sidebar, for the links at the end of a page. */
export const componentSequence = componentCategories.flatMap((category) =>
  documentationComponents.filter(
    (item) => item.category === category && !item.path.includes('#')
  )
);
