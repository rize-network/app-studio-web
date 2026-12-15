import React from 'react';
import {
  BrowserRouter,
  MemoryRouter,
  Route,
  Routes,
  useHref,
  useInRouterContext,
  useNavigate,
} from 'react-router-dom';
import renderer from './actRenderer.test-utils';
import {
  Link,
  LinkAdapterProvider,
  clearLinkAdapter,
  registerLinkAdapter,
  type LinkAdapter,
} from 'src/components/Link/Link';

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { vi } from 'vitest';

const routerAdapter: LinkAdapter = {
  useHref,
  useInRouterContext,
  useNavigate,
};

afterEach(() => {
  clearLinkAdapter();
  cleanup();
});

test('should render Link standalone without any router context or adapter', () => {
  render(<Link to="/standalone">Standalone</Link>);
  const link = screen.getByRole('link', { name: 'Standalone' });
  expect(link).toHaveAttribute('href', '/standalone');
});

test('should render Link component with injected LinkAdapterProvider', () => {
  render(
    <LinkAdapterProvider adapter={routerAdapter}>
      <BrowserRouter>
        <Link to={'/'}>Default</Link>
      </BrowserRouter>
    </LinkAdapterProvider>
  );
  expect(screen.getByRole('link', { name: 'Default' })).toHaveAttribute(
    'href',
    '/'
  );
});

test('Link navigates client-side through registerLinkAdapter (e.g. react-router v8 hooks)', () => {
  registerLinkAdapter(routerAdapter);
  render(
    <MemoryRouter initialEntries={['/']}>
      <Link to="/settings">Go settings</Link>
      <Routes>
        <Route path="/" element={<div>Home page</div>} />
        <Route path="/settings" element={<div>Settings page</div>} />
      </Routes>
    </MemoryRouter>
  );
  expect(screen.getByText('Home page')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('link', { name: 'Go settings' }));
  expect(screen.getByText('Settings page')).toBeInTheDocument();
});

test('Link supports custom navigate callback, onNavigate prop, and custom adapter component', () => {
  const navigate = vi.fn();
  const { rerender } = render(
    <Link to="/billing" onNavigate={navigate}>
      Billing
    </Link>
  );
  fireEvent.click(screen.getByRole('link', { name: 'Billing' }));
  expect(navigate).toHaveBeenCalledWith('/billing', expect.anything());

  // Custom Link component adapter
  const CustomAnchor = React.forwardRef<
    HTMLAnchorElement,
    {
      to: string;
      children?: React.ReactNode;
    } & React.AnchorHTMLAttributes<HTMLAnchorElement>
  >(({ to, children, ...rest }, ref) => (
    <a ref={ref} data-custom-router="true" href={`/custom${to}`} {...rest}>
      {children}
    </a>
  ));
  CustomAnchor.displayName = 'CustomAnchor';
  rerender(
    <Link to="/profile" adapter={{ component: CustomAnchor }}>
      Profile
    </Link>
  );
  const customLink = screen.getByRole('link', { name: 'Profile' });
  expect(customLink).toHaveAttribute('data-custom-router', 'true');
  expect(customLink).toHaveAttribute('href', '/custom/profile');
});

test('should render Link component with correct text', () => {
  render(
    <LinkAdapterProvider adapter={routerAdapter}>
      <BrowserRouter>
        <Link to="/" role="Link">
          Link
        </Link>
      </BrowserRouter>
    </LinkAdapterProvider>
  );
  const LinkElement = screen.getByRole('Link');
  expect(LinkElement).toBeInTheDocument();
  expect(LinkElement).toHaveTextContent('Link');
});

test('should render Link component with correct class name', () => {
  render(
    <LinkAdapterProvider adapter={routerAdapter}>
      <BrowserRouter>
        <Link
          role="Link"
          to={'https://www.npmjs.com/package/app-studio'}
          className="link"
        >
          External
        </Link>
      </BrowserRouter>
    </LinkAdapterProvider>
  );
  const LinkElement = screen.getByRole('Link');
  expect(LinkElement).toHaveClass('link');
});

test('Link to have text decoration underline on hover should match snapshot', () => {
  const tree = renderer
    .create(
      <LinkAdapterProvider adapter={routerAdapter}>
        <BrowserRouter>
          <Link
            to={'https://www.npmjs.com/package/app-studio'}
            underline="hover"
          >
            Link
          </Link>
        </BrowserRouter>
      </LinkAdapterProvider>
    )
    .toJSON();
  expect(tree).toMatchSnapshot();
});

test('Link to open external link in a new tab should match snapshot', () => {
  const tree = renderer
    .create(
      <LinkAdapterProvider adapter={routerAdapter}>
        <BrowserRouter>
          {' '}
          <Link
            to={'https://www.npmjs.com/package/app-studio'}
            isExternal
            iconSize="sm"
          >
            External
          </Link>
        </BrowserRouter>
      </LinkAdapterProvider>
    )
    .toJSON();
  expect(tree).toMatchSnapshot();
});
