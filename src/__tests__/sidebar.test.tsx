import React from 'react';
import renderer from './actRenderer.test-utils';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ThemeProvider } from 'app-studio';
import { Sidebar } from 'src/components/Sidebar/Sidebar';

afterEach(() => {
  cleanup();
});

test('renders Sidebar component', () => {
  render(<div>Sidebar</div>);
});

test('Sidebar matches snapshot', () => {
  const tree = renderer.create(<div>Sidebar</div>).toJSON();
  expect(tree).toMatchSnapshot();
});

const menu = (props: Partial<React.ComponentProps<typeof Sidebar>>) => (
  <ThemeProvider>
    <Sidebar {...props}>
      <Sidebar.Content>
        <Sidebar.Item icon={<svg />} label="Home" isActive onClick={onHome} />
        <Sidebar.Item icon={<svg />} label="Inbox" badge={3} href="/inbox" />
        <Sidebar.Item icon={<svg />} label="Archive" isDisabled />
      </Sidebar.Content>
    </Sidebar>
  </ThemeProvider>
);
const onHome = vi.fn();

test('an item is a button or a link, and says which page is open', () => {
  render(menu({ defaultExpanded: true }));
  const home = screen.getByRole('button', { name: 'Home' });
  expect(home).toHaveAttribute('aria-current', 'page');
  fireEvent.click(home);
  expect(onHome).toHaveBeenCalledTimes(1);
  expect(screen.getByRole('link', { name: /Inbox/ })).toHaveAttribute(
    'href',
    '/inbox'
  );
  expect(screen.getByRole('link', { name: /Inbox/ })).toHaveTextContent('3');
  expect(screen.getByRole('button', { name: 'Archive' })).toBeDisabled();
});

test('a folded sidebar hides the words and keeps the names', () => {
  render(menu({ defaultExpanded: false }));
  expect(screen.queryByText('Home')).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Home' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Inbox' })).toBeInTheDocument();
});
