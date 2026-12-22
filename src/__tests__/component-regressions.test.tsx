import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from 'app-studio';
import { Formik, Form } from 'formik';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Icon, clearRegisteredIcons } from '../components/Icon/Icon';
import { IconPicker } from '../components/IconPicker/IconPicker';
import { FormikChatInput } from '../components/Formik/Formik.ChatInput';
import { FormikOTPInput } from '../components/Formik/Formik.OTPInput';
import { NavigationMenu } from '../components/NavigationMenu/NavigationMenu';

const renderWithTheme = (children: React.ReactNode) =>
  render(
    <MemoryRouter>
      <ThemeProvider>{children}</ThemeProvider>
    </MemoryRouter>
  );

afterEach(() => {
  cleanup();
  clearRegisteredIcons();
  vi.restoreAllMocks();
});

describe('Icon names', () => {
  it('warns once about a name that renders nothing', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    renderWithTheme(
      <>
        <Icon name="not-a-registered-icon" />
        <Icon name="not-a-registered-icon" />
      </>
    );
    const warnings = warn.mock.calls.filter(([message]) =>
      String(message).includes('not-a-registered-icon')
    );
    expect(warnings).toHaveLength(1);
    expect(warnings[0][0]).toContain('registerIcons');
  });

  it('stays quiet when a fallback covers the missing name', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    renderWithTheme(<Icon name="covered-icon" fallback={<i>?</i>} />);
    expect(warn).not.toHaveBeenCalled();
  });
});

describe('IconPicker', () => {
  it('draws its icons without any setup and picks one from the keyboard', async () => {
    const onChange = vi.fn();
    renderWithTheme(<IconPicker label="Icon" onChange={onChange} />);
    const trigger = screen.getByRole('button', { name: /^Icon/ });
    fireEvent.keyDown(trigger, { key: 'Enter' });
    expect(trigger.getAttribute('aria-expanded')).toBe('true');

    fireEvent.change(screen.getByPlaceholderText('Search icons...'), {
      target: { value: 'camera' },
    });
    const camera = screen.getByRole('option', { name: 'camera' });
    await waitFor(() => expect(camera.querySelector('svg')).toBeTruthy(), {
      timeout: 10000,
    });
    fireEvent.keyDown(camera, { key: 'Enter' });
    expect(onChange).toHaveBeenCalledWith('camera');
  }, 15000);
});

describe('Formik fields', () => {
  it('never writes a one-time code to the console', () => {
    const outputs = (['log', 'info', 'debug', 'warn'] as const).map((method) =>
      vi.spyOn(console, method).mockImplementation(() => {})
    );
    renderWithTheme(
      <Formik initialValues={{ code: '482913' }} onSubmit={() => {}}>
        <FormikOTPInput name="code" type="password" />
      </Formik>
    );
    outputs.forEach((output) =>
      expect(JSON.stringify(output.mock.calls)).not.toContain('482913')
    );
  });

  it('does not nest a form inside the form', () => {
    const { container } = renderWithTheme(
      <Formik initialValues={{ message: '' }} onSubmit={() => {}}>
        <Form>
          <FormikChatInput name="message" />
        </Form>
      </Formik>
    );
    expect(container.querySelectorAll('form')).toHaveLength(1);
  });
});

describe('NavigationMenu', () => {
  it('does not show the underline of a browser link', () => {
    renderWithTheme(
      <NavigationMenu items={[{ id: 'home', label: 'Home', href: '/home' }]} />
    );
    const link = screen.getByRole('link', { name: 'Home' });
    expect(getComputedStyle(link).textDecoration).toContain('none');
  });
});
