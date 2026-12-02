import React, { useState } from 'react';
import { Animation, Text, Vertical } from 'app-studio';
import {
  ArrowRight,
  ArrowUpRight,
  Braces,
  Check,
  Layers,
  Monitor,
  Moon,
  Move,
  Palette,
  Smartphone,
  Sparkles,
  Sun,
} from 'lucide-react';
import { Button } from 'src/components/Button/Button';
import {
  CodeWindow,
  DeveloperResources,
  FinalCallout,
  MarketingLayout,
  Questions,
  QuickStart,
} from './marketing/MarketingLayout';

const starter = `import { ThemeProvider, ResponsiveProvider,
  Vertical, Text, Animation } from 'app-studio';

export default function App() {
  return (
    <ThemeProvider theme={{ primary: 'color-blue-900' }}>
      <ResponsiveProvider>
        <Vertical
          gap={16}
          padding={32}
          media={{ mobile: { padding: 16 } }}
          animate={Animation.fadeIn()}
        >
          <Text color="theme-primary" fontSize={28}>
            Make room for your ideas.
          </Text>
        </Vertical>
      </ResponsiveProvider>
    </ThemeProvider>
  );
}`;

const comparisons = [
  [
    'Tailwind CSS',
    'Style a React screen with typed CSS props.',
    '/compare/tailwind-css',
  ],
  [
    'shadcn/ui',
    'Customize a component you can upgrade or own.',
    '/compare/shadcn-ui',
  ],
  ['Material UI', 'Share a settings screen with Expo.', '/compare/material-ui'],
];

export function StylePlayground() {
  const [dark, setDark] = useState(false);
  const [compact, setCompact] = useState(false);
  const [color, setColor] = useState('blue');
  const [animation, setAnimation] = useState(0);
  const colors = { blue: '#1e3a8a', violet: '#6d28d9', orange: '#c2410c' };
  const sample = `<Vertical\n  padding={${
    compact ? 12 : 24
  }} gap={12}\n  borderRadius={16}\n  backgroundColor="${
    dark ? 'color-gray-900' : 'color-white'
  }"\n  animate={Animation.fadeIn()}\n>\n  <Text color="color-${color}-${
    dark ? 200 : 900
  }">Make it yours.</Text>\n</Vertical>`;
  return (
    <div className="m-playground" id="style-playground">
      <CodeWindow code={sample} filename="YourComponent.tsx">
        <div className="m-playground-toolbar">
          <span>
            <span className="m-status-dot" /> LIVE PREVIEW
          </span>
          <div>
            <Button
              variant="ghost"
              size="sm"
              ariaLabel="Toggle preview theme"
              aria-pressed={dark}
              onClick={() => setDark(!dark)}
            >
              {dark ? <Sun size={16} /> : <Moon size={16} />}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              ariaLabel="Toggle compact spacing"
              aria-pressed={compact}
              onClick={() => setCompact(!compact)}
            >
              <Move size={16} />
            </Button>
          </div>
        </div>
        <div className={`m-playground-preview ${dark ? 'is-dark' : ''}`}>
          <Vertical
            key={animation}
            padding={compact ? 12 : 24}
            gap={12}
            borderRadius={16}
            backgroundColor={dark ? 'color-gray-900' : 'color-white'}
            animate={
              animation ? Animation.fadeIn({ duration: '0.5s' }) : undefined
            }
            width="100%"
          >
            <div
              className="m-preview-icon"
              style={{
                color: dark ? '#cbd5e1' : colors[color as keyof typeof colors],
              }}
            >
              <Sparkles size={23} />
            </div>
            <Text
              as="p"
              fontSize={22}
              fontWeight={650}
              color={`color-${color}-${dark ? 200 : 900}`}
              margin={0}
            >
              Make it yours.
            </Text>
            <Text
              fontSize={12}
              color={dark ? 'color-gray-300' : 'color-gray-600'}
              lineHeight="1.6"
            >
              Typed styles, rendered live.
            </Text>
            <Button
              size="sm"
              backgroundColor={colors[color as keyof typeof colors]}
              textColor="#fff"
              rightIcon={<ArrowRight size={15} />}
              onClick={() => setAnimation(animation + 1)}
            >
              Play animation
            </Button>
          </Vertical>
        </div>
        <div className="m-playground-swatches">
          <span className="m-mono">YOUR PALETTE</span>
          <div>
            {Object.entries(colors).map(([name, hex]) => (
              <Button
                key={name}
                size="sm"
                variant="ghost"
                ariaLabel={`Use ${name} palette`}
                aria-pressed={color === name}
                onClick={() => setColor(name)}
              >
                <span className="m-swatch" style={{ backgroundColor: hex }}>
                  {color === name && <Check size={12} />}
                </span>
              </Button>
            ))}
          </div>
          <span className="m-mono">PROPS → PIXELS</span>
        </div>
      </CodeWindow>
    </div>
  );
}

export default function AppStudioPage() {
  return (
    <MarketingLayout product="studio">
      <section className="m-container m-hero m-studio-hero">
        <div className="m-hero-copy">
          <a className="m-announcement" href="/docs/AppStudio">
            <span className="m-status-dot" /> APP STUDIO · STYLING FOR REACT{' '}
            <ArrowUpRight size={14} />
          </a>
          <h1>
            Style React with{' '}
            <span className="m-highlight">the CSS you know.</span>
          </h1>
          <p>
            Type <code>padding</code>, <code>gap</code> or{' '}
            <code>backgroundColor</code> in JSX. Get TypeScript autocomplete and
            keep responsive values, themes and motion next to your markup.
          </p>
          <div className="m-actions">
            <a className="m-link-button" href="#get-started">
              Get started <ArrowRight size={17} />
            </a>
            <a className="m-text-link" href="#comparisons">
              Compare UI stacks <ArrowRight size={16} />
            </a>
          </div>
          <div className="m-hero-notes">
            <span>
              <Check size={14} /> Typed style props
            </span>
            <span>
              <Check size={14} /> Web + Native
            </span>
            <span>
              <Check size={14} /> MIT licensed
            </span>
          </div>
        </div>
        <StylePlayground />
      </section>
      <div className="m-container m-tech-strip">
        <span>
          <Braces size={19} /> Style props
        </span>
        <span>
          <Palette size={19} /> Theme tokens
        </span>
        <span>
          <Monitor size={19} /> Responsive
        </span>
        <span>
          <Move size={19} /> Animation
        </span>
      </div>
      <section className="m-section m-container">
        <div className="m-split-heading">
          <h2>Make the change where you see it.</h2>
          <p>
            Read the markup and the styling together. Change a single value
            without hunting for the rule that sets it.
          </p>
        </div>
        <div className="m-feature-grid">
          {[
            {
              icon: Braces,
              title: 'Let React set the value.',
              text: 'Use gap={compact ? 8 : 12} when spacing depends on state. TypeScript checks the prop at the call site.',
            },
            {
              icon: Palette,
              title: 'Change the theme in one place.',
              text: 'Set light and dark values for theme-primary once. Components that use the token pick up the new color.',
            },
            {
              icon: Move,
              title: 'Keep responsive rules with the layout.',
              text: 'Set the default padding and its mobile override on the same component. Review both values in one diff.',
            },
          ].map(({ icon: Icon, title, text }) => (
            <article className="m-feature" key={title}>
              <div className="m-feature-icon">
                <Icon size={25} strokeWidth={1.6} />
              </div>
              <h3>{title}</h3>
              <p>{text}</p>
              <a href="/docs/AppStudio">
                See it in the guide <ArrowUpRight size={14} />
              </a>
            </article>
          ))}
        </div>
      </section>
      <section className="m-engine-section">
        <div className="m-container m-engine-grid">
          <div>
            <h2>Start with styles. Add the controls you need.</h2>
            <p>
              Use <code>app-studio</code> to style your own UI. Add a Button,
              Switch or complete settings panel when you want the behavior
              already built.
            </p>
            <a className="m-text-link" href="/components">
              Discover the component library <ArrowRight size={16} />
            </a>
          </div>
          <div className="m-layer-stack">
            <a href="/components">
              <h3>
                <Layers size={24} /> @app-studio/components{' '}
                <ArrowUpRight size={19} />
              </h3>
              <p>
                Install by component. Use an npm import or bring the source into
                your project.
              </p>
            </a>
            <div className="m-layer-connector" aria-hidden="true">
              built on ↓
            </div>
            <a href="/docs/AppStudio" className="m-layer-core">
              <h3>
                <Braces size={24} /> app-studio <ArrowUpRight size={19} />
              </h3>
              <p>
                Style your own layouts with typed props, shared theme tokens and
                motion.
              </p>
            </a>
            <div className="m-layer-platforms">
              <span>
                <Monitor size={16} /> React DOM
              </span>
              <span>
                <Smartphone size={16} /> React Native
              </span>
            </div>
          </div>
        </div>
      </section>
      <section
        id="comparisons"
        className="m-container m-section m-stack-comparisons"
        aria-labelledby="stack-comparisons-title"
      >
        <h2 id="stack-comparisons-title">
          Compare with the stack you use today.
        </h2>
        <div className="m-stack-options">
          {comparisons.map(([name, task, href]) => (
            <a key={name} href={href}>
              <h3>
                {name} <ArrowUpRight aria-hidden="true" size={17} />
              </h3>
              <p>{task}</p>
            </a>
          ))}
        </div>
        <a
          className="m-agent-workflow"
          href="/compare/tailwind-css#agent-recipe"
        >
          <div>
            <h3>Give your agent a working example.</h3>
            <p>
              See how DeepSeek handled Play, Pause, Replay and reduced motion
              with the same task and two prompts.
            </p>
          </div>
          <span>
            See the runs <ArrowUpRight aria-hidden="true" size={17} />
          </span>
        </a>
      </section>
      <QuickStart studio code={starter} />
      <DeveloperResources studio />
      <Questions studio />
      <FinalCallout studio />
    </MarketingLayout>
  );
}
