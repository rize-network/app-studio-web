import React from 'react';
import {
  cleanup,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { Routes, Route } from 'react-router-dom';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import AppStudioPage from 'src/pages/appStudio.page';
import LandingPage from 'src/pages/landing.page';
import App from 'src/App';
import { CopyCode } from 'src/pages/marketing/MarketingLayout';
import { showcaseEntries } from 'src/pages/showcase/catalog';
import { SITE_URL } from 'src/seo';
import { renderSite as show, showEverything } from './siteRenderer.test-utils';

let restoreObserver: () => void;
beforeEach(() => {
  restoreObserver = showEverything();
  window.history.replaceState(null, '', '/');
});
afterEach(() => {
  cleanup();
  restoreObserver();
  vi.restoreAllMocks();
});

test.each([
  ['/', 'React components without the class names.', undefined],
  ['/components', 'Every component, live.', 'Components'],
  ['/app-studio', 'Style React with the CSS you know.', 'Styling engine'],
  ['/compare/shadcn-ui', 'App Studio or shadcn/ui?', 'Compare'],
  ['/compare/tailwind-css', 'App Studio or Tailwind CSS?', 'Compare'],
])(
  '%s has its title, its address and its place in the navigation',
  async (path, title, link) => {
    show(<App />, path);
    expect(
      await screen.findByRole('heading', { level: 1 }, { timeout: 15000 })
    ).toHaveTextContent(title);
    const navigation = screen.getByRole('navigation', {
      name: 'Main navigation',
    });
    const current = within(navigation).queryByRole('link', { current: 'page' });
    if (link) expect(current).toHaveTextContent(link);
    else expect(current).toBeNull();
    await waitFor(() =>
      expect(
        document.head.querySelector('link[rel="canonical"]')
      ).toHaveAttribute('href', SITE_URL + path)
    );
  },
  20000
);

test('an unknown address says so and leads back to the components', async () => {
  show(<App />, '/nothing/here');
  expect(
    await screen.findByRole('heading', { level: 1 }, { timeout: 15000 })
  ).toHaveTextContent('There is no page here.');
  expect(
    screen.getByRole('link', { name: 'Browse the components' })
  ).toHaveAttribute('href', '/components');
}, 20000);

test('the landing page runs the components of the family people pick', async () => {
  show(<LandingPage />);
  const browse = document.querySelector<HTMLElement>('#browse')!;
  const family = within(browse).getByRole('group', {
    name: 'Component family',
  });
  fireEvent.click(within(family).getByRole('button', { name: 'Actions' }));
  expect(
    within(family).getByRole('button', { name: 'Actions' })
  ).toHaveAttribute('aria-pressed', 'true');
  const card = within(browse)
    .getByRole('heading', { name: 'Button' })
    .closest('article')!;
  expect(
    (await within(card).findAllByRole('button', {}, { timeout: 15000 })).length
  ).toBeGreaterThan(0);
  // Every component of the family is one click away, shown above or not.
  for (const entry of showcaseEntries.filter(
    (item) => item.category === 'Actions'
  ))
    expect(
      within(browse)
        .getAllByRole('link', { name: entry.name })
        .some((item) => item.getAttribute('href') === entry.href)
    ).toBe(true);
}, 20000);

test('the landing page switch stops the motion of its examples', async () => {
  show(<LandingPage />);
  const motion = document.querySelector<HTMLElement>('#motion')!;
  expect(motion.querySelector('[data-reduced]')).toBeNull();
  fireEvent.click(
    within(motion).getByRole('switch', { name: 'Prefer reduced motion' })
  );
  expect(motion.querySelector('[data-reduced]')).not.toBeNull();
});

test('the gallery keeps the chosen category in its address', async () => {
  window.history.replaceState(null, '', '/components?category=Motion');
  show(<App />, '/components?category=Motion');
  const group = await screen.findByRole(
    'group',
    { name: 'Component category' },
    { timeout: 15000 }
  );
  await waitFor(() =>
    expect(
      within(group).getByRole('button', { name: 'Motion' })
    ).toHaveAttribute('aria-pressed', 'true')
  );
  expect(
    screen.queryByRole('heading', { level: 2, name: 'Forms' })
  ).not.toBeInTheDocument();
  fireEvent.click(within(group).getByRole('button', { name: 'All' }));
  expect(window.location.search).toBe('');
  expect(
    screen.getByRole('heading', { level: 2, name: 'Forms' })
  ).toBeInTheDocument();
}, 20000);

test('core preview updates the displayed props and palette', () => {
  show(<AppStudioPage />);
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
    /Style React with\s*the CSS you know\./
  );
  const code = screen.getByLabelText('YourComponent.tsx code example');
  fireEvent.click(screen.getByRole('button', { name: 'Toggle preview theme' }));
  expect(code).toHaveTextContent('color-gray-900');
  fireEvent.click(
    screen.getByRole('button', { name: 'Toggle compact spacing' })
  );
  expect(code).toHaveTextContent('padding={12}');
  fireEvent.click(screen.getByRole('button', { name: 'Use violet palette' }));
  expect(code).toHaveTextContent('color-violet-200');
  expect(
    screen.getByRole('button', { name: 'Use violet palette' })
  ).toHaveAttribute('aria-pressed', 'true');
});

test('mobile navigation opens and closes after following a link', () => {
  show(<LandingPage />);
  fireEvent.click(screen.getByRole('button', { name: 'Open navigation' }));
  expect(
    screen.getByRole('button', { name: 'Close navigation' })
  ).toHaveAttribute('aria-expanded', 'true');
  const link = within(
    screen.getByRole('navigation', { name: 'Main navigation' })
  ).getByRole('link', { name: 'Docs' });
  link.addEventListener('click', (event) => event.preventDefault());
  fireEvent.click(link);
  expect(
    screen.getByRole('button', { name: 'Open navigation' })
  ).toHaveAttribute('aria-expanded', 'false');
});

test('mobile navigation dismisses with Escape and an outside touch', () => {
  show(<LandingPage />);
  fireEvent.click(screen.getByRole('button', { name: 'Open navigation' }));
  fireEvent.keyDown(document, { key: 'Escape' });
  expect(screen.getByRole('button', { name: 'Open navigation' })).toHaveFocus();
  fireEvent.click(screen.getByRole('button', { name: 'Open navigation' }));
  fireEvent.pointerDown(document.body);
  expect(
    screen.getByRole('button', { name: 'Open navigation' })
  ).toHaveAttribute('aria-expanded', 'false');
});

test('copy reports success and clipboard failures without throwing', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', {
    value: { writeText },
    configurable: true,
  });
  show(<CopyCode code="npm install app-studio" />);
  fireEvent.click(screen.getByRole('button', { name: 'Copy code' }));
  await waitFor(() =>
    expect(screen.getByRole('status')).toHaveTextContent('Copied')
  );
  expect(writeText).toHaveBeenCalledWith('npm install app-studio');
  writeText.mockRejectedValueOnce(new Error('Unavailable'));
  fireEvent.click(screen.getByRole('button', { name: 'Copy code' }));
  await waitFor(() =>
    expect(screen.getByRole('status')).toHaveTextContent(
      'Select and copy the code manually.'
    )
  );
});

test('setup guide renders inline code within paragraphs and working code examples', async () => {
  const { default: DocsPage } = await import('src/pages/docs/docs.page');
  const { container } = show(
    <Routes>
      <Route path="/docs/:componentName" element={<DocsPage />} />
    </Routes>,
    '/docs/AppStudio'
  );
  expect(
    await screen.findByRole(
      'heading',
      { level: 1, name: 'The styling engine' },
      { timeout: 15000 }
    )
  ).toBeInTheDocument();
  expect(container.querySelector('.docs-prose p pre')).toBeNull();
  expect(container.querySelector('.docs-prose p code')).toHaveTextContent(
    'app-studio'
  );
  expect(
    screen.getByRole('heading', { name: 'Layout primitives' })
  ).toBeInTheDocument();
}, 20000);
