import React from 'react';
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { Route, Routes } from 'react-router-dom';
import DocsPage from 'src/pages/docs/docs.page';
import referenceNames from 'src/pages/docs/component-reference-names.json';
import { renderSite, showEverything } from './siteRenderer.test-utils';

let restoreObserver: () => void;
beforeEach(() => {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  vi.spyOn(console, 'log').mockImplementation(() => {});
  restoreObserver = showEverything();
});
afterEach(() => {
  cleanup();
  restoreObserver();
  vi.restoreAllMocks();
});

const settled = (text: string) =>
  waitFor(() => expect(screen.queryAllByText(text)).toHaveLength(0), {
    timeout: 15000,
  });
const noBrokenExample = () => {
  expect(document.querySelector('.s-demo-note[role="alert"]')).toBeNull();
  for (const text of [
    'This example needs an update.',
    'This example could not be rendered.',
  ])
    expect(screen.queryByText(text)).not.toBeInTheDocument();
};

/** In two files, so that they run side by side. */
export function testReferences(half: 0 | 1) {
  const middle = Math.ceil(referenceNames.length / 2);
  test.each(
    half ? referenceNames.slice(middle) : referenceNames.slice(0, middle)
  )(
    '%s runs its demo, its examples and its playground',
    async (name) => {
      renderSite(
        <Routes>
          <Route path="/docs/:componentName" element={<DocsPage />} />
        </Routes>,
        `/docs/${name}`
      );
      await screen.findByRole(
        'heading',
        { level: 2, name: 'Examples' },
        { timeout: 15000 }
      );
      expect(
        screen.getByRole('heading', { level: 2, name: 'Props' })
      ).toBeInTheDocument();
      await settled('Loading example…');
      noBrokenExample();
      fireEvent.click(
        screen.getByRole('button', { name: 'Open the playground' })
      );
      await screen.findByRole(
        'region',
        { name: 'Component playground' },
        { timeout: 15000 }
      );
      await settled('Loading preview…');
      noBrokenExample();
    },
    20000
  );
}
