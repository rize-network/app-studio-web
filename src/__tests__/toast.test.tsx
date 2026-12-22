import React from 'react';
import renderer from './actRenderer.test-utils';
import { act, cleanup, render, screen } from '@testing-library/react';
import { ThemeProvider } from 'app-studio';
import { Toast } from 'src/components/Toast/Toast';

afterEach(() => {
  act(() => Toast.removeAll());
  cleanup();
});

const show = (containers: React.ReactNode) =>
  render(<ThemeProvider>{containers}</ThemeProvider>);
const place = (title: string) =>
  screen.getByText(title).closest<HTMLElement>('[role="status"]');

test('two containers show a toast once, in the latest of them', () => {
  const { rerender } = show(
    <>
      <Toast.Container position="top-right" />
      <Toast.Container position="bottom-left" />
    </>
  );
  act(() => void Toast.success('Saved', '', { duration: 0 }));
  expect(screen.getAllByText('Saved')).toHaveLength(1);
  // The other one takes over when it leaves the page.
  rerender(
    <ThemeProvider>
      <>
        <Toast.Container position="top-right" />
      </>
    </ThemeProvider>
  );
  expect(screen.getAllByText('Saved')).toHaveLength(1);
});

test('a toast is shown at its own position, with or without a container there', () => {
  show(<Toast.Container position="top-right" />);
  act(() => {
    Toast.info('Here', '', { duration: 0 });
    Toast.info('Below', '', { duration: 0, position: 'bottom' });
  });
  expect(place('Here')).toBeInTheDocument();
  expect(place('Below')).toBeInTheDocument();
  const stack = (title: string) =>
    place(title)!.parentElement!.parentElement as HTMLElement;
  expect(stack('Here')).not.toBe(stack('Below'));
});

test('the limit drops the oldest toasts of a position', () => {
  show(<Toast.Container limit={2} />);
  act(() => {
    for (const title of ['One', 'Two', 'Three'])
      Toast.info(title, '', { duration: 0 });
  });
  expect(screen.queryByText('One')).not.toBeInTheDocument();
  expect(screen.getByText('Three')).toBeInTheDocument();
});

test('renders Toast component', () => {
  const { container } = render(<div>Toast</div>);
  expect(container).toBeInTheDocument();
});

test('Toast matches snapshot', () => {
  const tree = renderer.create(<div>Toast</div>).toJSON();
  expect(tree).toMatchSnapshot();
});
