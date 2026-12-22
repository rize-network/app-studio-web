import React, { useEffect, useRef, useState } from 'react';
import type { ShowcaseEntry } from './catalog';
import { demoModules } from './demos';
import { useNearScreen } from './useNearScreen';

/** One demo that breaks must not take the page with it. */
class DemoBoundary extends React.Component<
  { children: React.ReactNode; name: string },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <p className="s-demo-note" role="alert">
        The {this.props.name} demo could not run in this browser.
      </p>
    ) : (
      this.props.children
    );
  }
}

/**
 * The component itself, running. Its code is only loaded when the card comes
 * near the screen, so a page can hold every component of the library.
 */
export function LiveDemo({ entry }: { entry: ShowcaseEntry }) {
  const box = useRef<HTMLDivElement>(null);
  const [demo, setDemo] = useState<{ Component?: React.ComponentType }>();
  const [failed, setFailed] = useState(false);

  const near = useNearScreen(box);
  useEffect(() => {
    if (!near) return;
    let active = true;
    demoModules[entry.category]().then(
      ({ demos }) => active && setDemo({ Component: demos[entry.name] }),
      () => active && setFailed(true)
    );
    return () => {
      active = false;
    };
  }, [entry, near]);

  const Component = demo?.Component;
  return (
    <div className="s-demo" ref={box} data-demo={entry.name}>
      {Component ? (
        <DemoBoundary name={entry.name}>
          <Component />
        </DemoBoundary>
      ) : failed ? (
        <p className="s-demo-note" role="alert">
          The {entry.name} demo did not load. Reload the page to try again.
        </p>
      ) : (
        <span className="s-demo-placeholder" aria-hidden="true" />
      )}
    </div>
  );
}
