import React, { useState } from 'react';
import { MotionProvider, useMotion } from 'app-studio';
import { ArrowRight, ChevronDown } from 'lucide-react';
import { Switch } from 'src/components/Form/Switch/Switch';
import {
  CodeWindow,
  CopyCode,
  MarketingLayout,
} from 'src/pages/marketing/MarketingLayout';
import { BenchmarkBars } from './compare/BenchmarkBars';
import { ComparisonTable } from './compare/ComparisonTable';
import { benchmark, shadcnRows } from './compare/compare.data';
import {
  findShowcaseEntry,
  showcaseCategories,
  showcaseEntries,
  type ShowcaseCategory,
} from './showcase/catalog';
import { HeroWall } from './showcase/HeroWall';
import { LiveDemo } from './showcase/LiveDemo';
import { ShowcaseCard } from './showcase/ShowcaseCard';
import './showcase/showcase.css';

const install = 'npm install @app-studio/components app-studio';

function InstallCommand() {
  return (
    <div className="s-install">
      <code>{install}</code>
      <CopyCode code={install} label="Copy install command" />
    </div>
  );
}

const pick = (names: string[]) =>
  names.flatMap((name) => findShowcaseEntry(name) ?? []);

/** The ones that say the most about each category, in the order they appear. */
export const highlights: Record<ShowcaseCategory, string[]> = {
  Actions: ['Button', 'ToggleGroup', 'Toggle', 'ShareButton', 'Link'],
  Forms: [
    'ComboBox',
    'ColorPicker',
    'TagInput',
    'DatePicker',
    'EmojiPicker',
    'Formik',
  ],
  Overlays: ['Command', 'Modal', 'Drawer', 'DropdownMenu', 'ContextMenu'],
  Navigation: ['Sidebar', 'NavigationMenu', 'Tabs', 'Accordion', 'Menubar'],
  Layout: ['Resizable', 'DragAndDrop', 'Card', 'PageLayout'],
  'Data display': ['Chart', 'Markdown', 'Table', 'Carousel'],
  Feedback: ['DataState', 'Toast', 'Alert', 'ProgressBar', 'StatePanel'],
  'AI & chat': ['ChatWidget', 'ContextPicker', 'BlockEditor', 'EditComponent'],
  Motion: ['Background', 'Draw', 'SharedLayout', 'Typewriter'],
};

function Browse() {
  const [category, setCategory] = useState<ShowcaseCategory>('Forms');
  const current = showcaseCategories.find((item) => item.id === category)!;
  const all = showcaseEntries.filter((item) => item.category === category);
  return (
    <section className="m-container s-block" id="browse">
      <header className="s-head">
        <h2>Use them before you install them.</h2>
        <p>
          Pick a family. Every card below is the component itself, and links to
          its props and examples.
        </p>
      </header>
      <div className="s-chips" role="group" aria-label="Component family">
        {showcaseCategories.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={item.id === category}
            onClick={() => setCategory(item.id)}
          >
            {item.id}
          </button>
        ))}
      </div>
      <p className="s-family">{current.summary}</p>
      <div className="s-stage" data-theme="light">
        <div className="s-grid" key={category}>
          {pick(highlights[category]).map((entry) => (
            <ShowcaseCard entry={entry} key={entry.name} />
          ))}
        </div>
      </div>
      <div className="s-directory">
        <p>
          All {all.length} in {category}:{' '}
          {all.map((entry, index) => (
            <React.Fragment key={entry.name}>
              {index > 0 && ', '}
              <a href={entry.href}>{entry.name}</a>
            </React.Fragment>
          ))}
        </p>
        <a className="m-link-button" href="/components">
          Open the full gallery <ArrowRight size={17} />
        </a>
      </div>
    </section>
  );
}

const motionDemos = ['SharedLayout', 'Presence', 'Stagger', 'Toast', 'CountUp'];
const motionCode = `<Presence show={open} enter="pop">
  <Card>Saved</Card>
</Presence>

<Stagger enter="fadeUp" step={70}>
  {rows}
</Stagger>

<View interactive="lift" />`;

function MotionStage() {
  const { reduced } = useMotion();
  return (
    <div
      className="s-stage s-motion-grid"
      data-theme="light"
      data-reduced={reduced || undefined}
    >
      {pick(motionDemos).map((entry) => (
        <ShowcaseCard entry={{ ...entry, wide: false }} key={entry.name} />
      ))}
      <CodeWindow filename="Motion is a prop" code={motionCode} />
    </div>
  );
}

function Motion() {
  const [reduced, setReduced] = useState(false);
  const { duration } = useMotion().tokens;
  return (
    <section className="s-band" id="motion">
      <div className="m-container s-block">
        <header className="s-head s-head-split">
          <div>
            <h2>Motion is already in there.</h2>
            <p>
              Menus, dialogs, tabs and toasts read the same four durations, so
              you set the pace of an app in one place. They keep still for
              visitors who prefer less motion. Turn the switch on to see it.
            </p>
          </div>
          <div className="s-motion-side">
            <Switch
              label="Prefer reduced motion"
              isChecked={reduced}
              onChange={setReduced}
            />
            <dl className="s-tokens">
              {(['fast', 'base', 'slow', 'scene'] as const).map((name) => (
                <div key={name}>
                  <dt>{name}</dt>
                  <dd>{duration[name]} ms</dd>
                </div>
              ))}
            </dl>
          </div>
        </header>
        <MotionProvider motion={{ reducedMotion: reduced ? 'always' : 'user' }}>
          <MotionStage />
        </MotionProvider>
        <p className="s-more">
          <a href="/docs/animation">
            Read the motion guide <ArrowRight size={16} />
          </a>
        </p>
      </div>
    </section>
  );
}

function AiEditing() {
  const step = (name: string, title: string, text: string) => {
    const entry = findShowcaseEntry(name)!;
    return (
      <article className="s-step" key={name}>
        <div className="s-step-text">
          <h3>{title}</h3>
          <p>{text}</p>
          <a href={entry.href}>{name}</a>
        </div>
        <LiveDemo entry={entry} />
      </article>
    );
  };
  return (
    <section className="m-container s-block" id="ai">
      <header className="s-head">
        <h2>Made for products that edit with AI.</h2>
        <p>
          New in 1.1. People point at what they mean, ask for a change, and
          compare the result before it replaces anything.
        </p>
      </header>
      <div className="s-steps">
        {step(
          'RegionMaskSelector',
          'Point at an area',
          'A rectangle, a brush or a lasso gives you the region, and a mask at the size of the file.'
        )}
        {step(
          'ContextSelector',
          'Point at an element',
          'Anything you mark can be outlined, clicked, and attached to the next message.'
        )}
        {step(
          'ChatComposer',
          'Ask for the change',
          'Typing @ lists what is on the page. What you pick travels with the text.'
        )}
        {step(
          'MediaRangeSelector',
          'Point at a moment',
          'Drag on the waveform, or click the words, to choose a passage of sound or video.'
        )}
      </div>
    </section>
  );
}

function Versus() {
  const rows = shadcnRows(showcaseEntries.length);
  return (
    <section className="m-container s-block" id="compare">
      <header className="s-head">
        <h2>Next to shadcn/ui and Tailwind.</h2>
        <p>
          They are good, and we use them as the bar. Here is where App Studio
          goes further, and where it does not.
        </p>
      </header>
      <ComparisonTable rows={rows} other="shadcn/ui + Tailwind" />
      <div className="s-versus-foot">
        <div>
          <h3>
            {benchmark.settings.appStudio.packages} packages instead of{' '}
            {benchmark.settings.shadcn.packages}
          </h3>
          <p>
            That is what the same settings screen pulls from npm. It is also
            lighter there. A simple sign-in screen is lighter with shadcn/ui.
          </p>
          <p className="s-links">
            <a href="/compare/shadcn-ui">Compare with shadcn/ui</a>
            <a href="/compare/tailwind-css">Compare with Tailwind CSS</a>
          </p>
        </div>
        <BenchmarkBars />
      </div>
    </section>
  );
}

const starter = `import { ThemeProvider, ResponsiveProvider } from 'app-studio';
import { Button, Card } from '@app-studio/components';

export default function App() {
  return (
    <ThemeProvider theme={{ primary: 'color-teal-700' }}>
      <ResponsiveProvider>
        <Card
          header="Team plan"
          views={{ header: { paddingBottom: 4 } }}
          media={{ mobile: { padding: 12 } }}
        >
          <Button onClick={() => alert('Hello')}>Invite</Button>
        </Card>
      </ResponsiveProvider>
    </ThemeProvider>
  );
}`;

function GetStarted() {
  return (
    <section className="s-band" id="get-started">
      <div className="m-container s-block s-start">
        <div>
          <h2>Start with one component.</h2>
          <p>
            Add the package to the React project you have. Wrap it once in
            ThemeProvider, then import what you need. The rest of your styles
            stay as they are.
          </p>
          <InstallCommand />
          <p>
            Need to change how a component behaves? Twelve of them, such as
            Button, Modal and Select, can be copied into your project as
            TypeScript source.
          </p>
          <div className="s-install">
            <code>npx @app-studio/cli add button --platform universal</code>
            <CopyCode
              code="npx @app-studio/cli add button --platform universal"
              label="Copy source command"
            />
          </div>
          <p className="s-links">
            <a href="/docs/installation">Installation guide</a>
            <a href="/docs/react-native">React Native setup</a>
            <a href="/docs/registry">Components available as source</a>
          </p>
        </div>
        <CodeWindow code={starter} />
      </div>
    </section>
  );
}

const questions = [
  [
    'Do I have to drop my current styles?',
    'No. The components bring their own styles and sit next to CSS modules, Tailwind or anything else. Start with one component on one screen.',
  ],
  [
    'How do I match my brand?',
    'Give ThemeProvider your colors: every component reads them. For one component, use its variants and sizes, or the views prop to style a part of it, such as the header of a Card.',
  ],
  [
    'What runs on React Native?',
    'The gallery marks each component that has a native build. The AI editing tools, which draw on a page, are for the web only. Some native features need an extra package: the setup guide lists them.',
  ],
  [
    'Can I use the styling engine alone?',
    'Yes. app-studio is a separate package with the layout primitives, style props, themes and motion. The components are built on it.',
  ],
];

function Faq() {
  return (
    <section className="m-container s-block s-faq">
      <h2>Questions people ask first.</h2>
      <div>
        {questions.map(([question, answer]) => (
          <details key={question}>
            <summary>
              {question}
              <ChevronDown size={18} aria-hidden="true" />
            </summary>
            <p>{answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export default function LandingPage() {
  return (
    <MarketingLayout>
      <div className="s-page">
        <section className="m-container s-hero">
          <div className="s-hero-copy">
            <h1>React components without the class names.</h1>
            <div>
              <p>
                {showcaseEntries.length} components for web and React Native.
                Style them with typed CSS props, get motion that respects your
                visitors, and update them from npm.
              </p>
              <div className="s-hero-actions">
                <a className="m-link-button" href="/components">
                  Browse the components <ArrowRight size={17} />
                </a>
                <InstallCommand />
              </div>
            </div>
          </div>
          <HeroWall />
        </section>
        <Browse />
        <Motion />
        <AiEditing />
        <Versus />
        <GetStarted />
        <Faq />
      </div>
    </MarketingLayout>
  );
}
