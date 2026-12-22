import React from 'react';
import { render, type RenderResult } from '@testing-library/react';
import { HelmetProvider } from 'react-helmet-async';
import { MemoryRouter } from 'react-router-dom';
import { ResponsiveProvider, ThemeProvider } from 'app-studio';

/** Renders a part of the website at a path, inside the providers it needs. */
export function renderSite(page: React.ReactNode, path = '/'): RenderResult {
  return render(
    <HelmetProvider>
      <MemoryRouter
        initialEntries={[path]}
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <ThemeProvider>
          <ResponsiveProvider>{page}</ResponsiveProvider>
        </ThemeProvider>
      </MemoryRouter>
    </HelmetProvider>
  );
}

/** Live demos wait until they are near the screen: here, everything is. */
export function showEverything() {
  class EverythingIsVisible {
    constructor(private report: IntersectionObserverCallback) {}
    observe(target: Element) {
      this.report(
        [{ isIntersecting: true, target } as IntersectionObserverEntry],
        this as unknown as IntersectionObserver
      );
    }
    unobserve() {}
    disconnect() {}
  }
  const previous = globalThis.IntersectionObserver;
  globalThis.IntersectionObserver =
    EverythingIsVisible as unknown as typeof IntersectionObserver;
  return () => {
    globalThis.IntersectionObserver = previous;
  };
}
