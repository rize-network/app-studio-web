import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { ResponsiveProvider, ThemeProvider } from 'app-studio';
import { act, cleanup, render } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';

// The examples are what people see and copy, so each one has to mount without
// throwing and without a single React error.
const modules = import.meta.glob<Record<string, unknown>>([
  '/src/components/**/examples/*.tsx',
  '/src/pages/docs/examples/*.tsx',
  '!/src/components/**/examples/index.tsx',
]);

// Limits of the test environment, not of the examples. app-studio recognizes
// the last property through `CSS.supports`, which jsdom does not have.
const ENVIRONMENT_NOISE =
  /not implemented|wrapped in act|not configured to support act|textDecorationThickness/i;

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

test.each(Object.keys(modules))(
  '%s',
  async (file) => {
    const errors = new Set<string>();
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation((...args) => {
      const message = args
        .map((arg) => (arg instanceof Error ? arg.message : String(arg)))
        .join(' ');
      if (!ENVIRONMENT_NOISE.test(message)) errors.add(message.slice(0, 400));
    });

    const examples = await modules[file]();
    for (const [name, Example] of Object.entries(examples)) {
      if (typeof Example !== 'function' || !/^[A-Z]/.test(name)) continue;
      const Component = Example as React.ComponentType;
      await act(async () => {
        render(
          <MemoryRouter
            future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
          >
            <ThemeProvider>
              <ResponsiveProvider>
                <Component />
              </ResponsiveProvider>
            </ThemeProvider>
          </MemoryRouter>
        );
      });
      cleanup();
    }
    expect([...errors]).toEqual([]);
  },
  20000
);
