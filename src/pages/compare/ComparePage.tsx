import React from 'react';
import { ArrowRight } from 'lucide-react';
import { Text, View } from 'app-studio';
import {
  CodeWindow,
  MarketingLayout,
} from 'src/pages/marketing/MarketingLayout';
import { showcaseEntries } from 'src/pages/showcase/catalog';
import 'src/pages/showcase/showcase.css';
import { BenchmarkBars } from './BenchmarkBars';
import { ComparisonTable } from './ComparisonTable';
import {
  benchmark,
  kilobytes,
  shadcnRows,
  tailwindRows,
  type ComparisonRow,
} from './compare.data';

const ours = `<View
  as="button"
  interactive="lift"
  padding="12px 20px"
  borderRadius={10}
  backgroundColor="theme-primary"
  color="color-white"
  media={{ tablet: { paddingInline: 32 } }}
>
  Publish
</View>`;
const tailwind = `<button
  className="rounded-[10px] bg-primary px-5 py-3
    text-white transition-transform duration-150
    hover:-translate-y-1 active:-translate-y-0.5
    motion-reduce:transform-none
    motion-reduce:transition-none md:px-8"
>
  Publish
</button>`;
const dialogOurs = `import { useState } from 'react';
import { Button, Modal } from '@app-studio/components';

export function DeleteProject() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Delete</Button>
      <Modal.Overlay isOpen={open} onClose={close}>
        <Modal.Container>
          <Modal.Header onClose={close}>Delete it?</Modal.Header>
          <Modal.Body>You have 30 days to undo.</Modal.Body>
        </Modal.Container>
      </Modal.Overlay>
    </>
  );
}`;
const dialogShadcn = `// After: pnpm dlx shadcn@latest add dialog
import {
  Dialog, DialogContent, DialogDescription,
  DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog';

export function DeleteProject() {
  return (
    <Dialog>
      <DialogTrigger>Delete</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete it?</DialogTitle>
          <DialogDescription>
            You have 30 days to undo.
          </DialogDescription>
        </DialogHeader>
      </DialogContent>
    </Dialog>
  );
}`;

interface Page {
  other: string;
  title: string;
  intro: string;
  rows: ReadonlyArray<ComparisonRow>;
  codeTitle: string;
  codeText: string;
  code: ReadonlyArray<readonly [string, string]>;
  pickOurs: string[];
  pickOther: string[];
  next: [string, string];
}
const pages: Record<'shadcn' | 'tailwind', Page> = {
  shadcn: {
    other: 'shadcn/ui',
    title: 'App Studio or shadcn/ui?',
    intro:
      'Both give you React components you can restyle. App Studio also runs on React Native, moves on its own, and needs no class names.',
    rows: shadcnRows(showcaseEntries.length),
    codeTitle: 'The same dialog',
    codeText:
      'App Studio is imported from npm and controlled with state. shadcn/ui is copied into your project first, then imported from there.',
    code: [
      ['App Studio', dialogOurs],
      ['shadcn/ui', dialogShadcn],
    ],
    pickOurs: [
      'You ship the same product on the web and on iOS or Android.',
      'You would rather update a package than maintain copied files.',
      'You need pickers, a block editor, or AI editing without assembling them.',
    ],
    pickOther: [
      'Your team already writes Tailwind and only targets the web.',
      'You want to own the source of every component from day one.',
      'You want a large community and many third-party registries.',
    ],
    next: ['/compare/tailwind-css', 'Compare with Tailwind CSS'],
  },
  tailwind: {
    other: 'Tailwind CSS',
    title: 'App Studio or Tailwind CSS?',
    intro:
      'Tailwind gives you classes. App Studio gives you the CSS properties themselves, as typed React props, on web and native, with components ready to use on top.',
    rows: tailwindRows,
    codeTitle: 'The same button',
    codeText:
      'It lifts on hover, sinks on click, widens on larger screens, and stays still when the visitor prefers reduced motion.',
    code: [
      ['App Studio', ours],
      ['Tailwind CSS', tailwind],
    ],
    pickOurs: [
      'You write React and want the compiler to check your styles.',
      'Your styles depend on state, data or a theme chosen at runtime.',
      'You also build for React Native.',
    ],
    pickOther: [
      'You need the smallest possible page and no styling runtime.',
      'Your project is not in React.',
      'Your team already knows the class names by heart.',
    ],
    next: ['/compare/shadcn-ui', 'Compare with shadcn/ui'],
  },
};

export function ComparePage({ with: key }: { with: keyof typeof pages }) {
  const page = pages[key];
  return (
    <MarketingLayout current="compare">
      <div className="s-page">
        <header className="m-container s-page-head">
          <h1>{page.title}</h1>
          <p>{page.intro}</p>
        </header>
        <section className="m-container s-block" aria-label="Comparison">
          <ComparisonTable rows={page.rows} other={page.other} />
        </section>
        <section className="m-container s-block">
          <header className="s-head">
            <h2>{page.codeTitle}</h2>
            <p>{page.codeText}</p>
          </header>
          {key === 'tailwind' && (
            <div className="s-try">
              <View
                as="button"
                type="button"
                interactive="lift"
                padding="12px 20px"
                border="none"
                borderRadius={10}
                backgroundColor="theme-primary"
                color="color-white"
                fontFamily="inherit"
                fontSize={16}
                fontWeight="600"
                cursor="pointer"
                media={{ tablet: { paddingInline: 32 } }}
              >
                Publish
              </View>
              <Text fontSize={15} color="color-gray-600">
                The App Studio version, running.
              </Text>
            </div>
          )}
          <div className="s-code-pair">
            {page.code.map(([name, code]) => (
              <CodeWindow key={name} filename={name} code={code} />
            ))}
          </div>
          <p className="s-more">
            <a href="/docs/migrate">
              Find the equivalent of what you use today <ArrowRight size={16} />
            </a>
          </p>
        </section>
        <section className="m-container s-block">
          <header className="s-head">
            <h2>What the page weighs</h2>
            <p>
              {key === 'shadcn' ? (
                <>
                  App Studio was{' '}
                  {kilobytes(
                    benchmark.settings.shadcn.bytes -
                      benchmark.settings.appStudio.bytes
                  )}{' '}
                  lighter on a settings screen, with{' '}
                  {benchmark.settings.appStudio.packages} npm packages instead
                  of {benchmark.settings.shadcn.packages}. shadcn/ui was{' '}
                  {kilobytes(
                    benchmark.signIn.appStudio.bytes -
                      benchmark.signIn.shadcn.bytes
                  )}{' '}
                  lighter on a sign-in screen.
                </>
              ) : (
                <>
                  For styling alone, Tailwind is lighter:{' '}
                  {kilobytes(benchmark.engine.tailwind)} against{' '}
                  {kilobytes(benchmark.engine.appStudio)} for the same settings
                  screen, React included. The gap closes, and can reverse, once
                  the screen needs real controls.
                </>
              )}
            </p>
          </header>
          <BenchmarkBars />
        </section>
        <section className="m-container s-block">
          <div className="s-pick">
            <div>
              <h2>Pick App Studio if</h2>
              <ul>
                {page.pickOurs.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              <a className="m-link-button" href="/components">
                Try the components <ArrowRight size={17} />
              </a>
            </div>
            <div>
              <h2>Pick {page.other} if</h2>
              <ul>
                {page.pickOther.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              <a className="m-text-link" href={page.next[0]}>
                {page.next[1]} <ArrowRight size={16} />
              </a>
            </div>
          </div>
        </section>
      </div>
    </MarketingLayout>
  );
}

export const CompareShadcnPage = () => <ComparePage with="shadcn" />;
export const CompareTailwindPage = () => <ComparePage with="tailwind" />;
