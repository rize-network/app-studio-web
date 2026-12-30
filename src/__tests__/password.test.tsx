import React from 'react';
import renderer from './actRenderer.test-utils';
import { Password, TextField } from 'src/components';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ResponsiveProvider, ThemeProvider } from 'app-studio';

afterEach(() => {
  cleanup();
});

test('renders Password component', () => {
  render(<Password name="username" role="textbox" />);
  const PasswordElement = screen.getByRole('textbox');
  expect(PasswordElement).toBeInTheDocument();
});

test('renders Password with specified role', () => {
  render(<Password name="username" role="textbox" />);
  const inputElement = screen.getByRole('textbox');
  expect(inputElement).toBeInTheDocument();
});

test('renders Password with placeholder', () => {
  render(<Password name="username" placeholder="Enter your name" />);
  const inputElement = screen.getByPlaceholderText('Enter your name');
  expect(inputElement).toBeInTheDocument();
});

test('renders with initial value', () => {
  render(<Password name="username" value="John" role="textbox" />);
  const inputElement = screen.getByRole('textbox');
  expect(inputElement).toHaveValue('John');
});

test('visibility toggle is an accessible 44x44 native button that does not submit parent forms', () => {
  const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault());
  render(
    <ThemeProvider>
      <ResponsiveProvider>
        <form onSubmit={onSubmit}>
          <Password
            name="secret"
            label="Password"
            showPasswordLabel="Reveal password"
            hidePasswordLabel="Conceal password"
          />
        </form>
      </ResponsiveProvider>
    </ThemeProvider>
  );

  const input = screen.getByLabelText('Password') as HTMLInputElement;
  expect(input.type).toBe('password');
  expect(input).toHaveStyle({ paddingRight: '44px' });

  const toggle = screen.getByRole('button', { name: 'Reveal password' });
  expect(toggle).toHaveAttribute('type', 'button');
  expect(toggle).toHaveAttribute('aria-pressed', 'false');
  expect(toggle).toHaveStyle({ minWidth: '44px', minHeight: '44px' });

  fireEvent.click(toggle);
  expect(onSubmit).not.toHaveBeenCalled();
  expect(input.type).toBe('text');
  expect(toggle).toHaveAttribute('aria-label', 'Conceal password');
  expect(toggle).toHaveAttribute('aria-pressed', 'true');

  fireEvent.click(toggle);
  expect(input.type).toBe('password');
  expect(toggle).toHaveAttribute('aria-label', 'Reveal password');
  expect(toggle).toHaveAttribute('aria-pressed', 'false');
});

test('disabled Password disables its visibility toggle button and ignores clicks', () => {
  render(
    <ThemeProvider>
      <Password name="secret" label="Password" isDisabled />
    </ThemeProvider>
  );
  const input = screen.getByLabelText('Password') as HTMLInputElement;
  const toggle = screen.getByRole('button', { name: 'Show password' });
  expect(toggle).toBeDisabled();
  fireEvent.click(toggle);
  expect(input.type).toBe('password');
});

test('TextField and Password enforce 16px mobile fontSize rules by default with preventMobileZoom opt-out', () => {
  const collectFontSize16Media = () =>
    Array.from(document.styleSheets)
      .flatMap((sheet) => {
        try {
          return Array.from(sheet.cssRules);
        } catch {
          return [];
        }
      })
      .map((rule) => rule.cssText)
      .filter((css) => css.includes('font-size: 16px'));

  const { unmount } = render(
    <ThemeProvider>
      <ResponsiveProvider>
        <TextField name="small" label="Small" size="sm" />
        <Password name="pass" label="Pass" size="xs" />
      </ResponsiveProvider>
    </ThemeProvider>
  );
  expect(collectFontSize16Media().length).toBeGreaterThan(0);
  unmount();

  const { container } = render(
    <ThemeProvider>
      <ResponsiveProvider>
        <TextField
          name="optout"
          label="OptOut"
          size="xs"
          preventMobileZoom={false}
        />
      </ResponsiveProvider>
    </ThemeProvider>
  );
  const optOutInput = container.querySelector('input[name="optout"]');
  expect(optOutInput).toBeInTheDocument();
  expect(optOutInput).not.toHaveAttribute('preventMobileZoom');
  expect(optOutInput).toHaveStyle({ fontSize: '12px' });
});

test('Password to match snapshot', () => {
  const tree = renderer
    .create(
      <Password
        error={true}
        name="name"
        variant="outline"
        placeholder="Name"
        helperText={'required'}
        size="xl"
        views={{
          container: {
            backgroundColor: 'red',
          },
          label: {
            fontSize: 15,
          },
          field: {
            backgroundColor: 'red',
          },
        }}
        isAutoFocus
      />
    )
    .toJSON();
  expect(tree).toMatchSnapshot();
});
