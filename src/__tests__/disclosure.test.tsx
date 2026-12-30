import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { vi } from 'vitest';
import { ThemeProvider } from 'app-studio';
import { Disclosure } from '../components/Disclosure/Disclosure';

afterEach(cleanup);

test('Disclosure renders an accessible 44px button trigger wired to a region panel', () => {
  const onOpenChange = vi.fn();
  render(
    <ThemeProvider>
      <Disclosure trigger="Advanced options" onOpenChange={onOpenChange}>
        <p>Hidden settings content</p>
      </Disclosure>
    </ThemeProvider>
  );

  const trigger = screen.getByRole('button', { name: 'Advanced options' });
  expect(trigger).toHaveAttribute('type', 'button');
  expect(trigger).toHaveAttribute('aria-expanded', 'false');
  expect(trigger).toHaveStyle({ minHeight: '44px' });

  const panelId = trigger.getAttribute('aria-controls');
  expect(panelId).toBeTruthy();
  const panel = document.getElementById(panelId!)!;
  expect(panel).toHaveAttribute('role', 'region');
  expect(panel).toHaveAttribute('aria-labelledby', trigger.id);
  expect(panel).toHaveAttribute('aria-hidden', 'true');
  expect(panel.firstElementChild).toHaveStyle({ visibility: 'hidden' });

  fireEvent.click(trigger);
  expect(onOpenChange).toHaveBeenCalledWith(true);
  expect(trigger).toHaveAttribute('aria-expanded', 'true');
  expect(panel).not.toHaveAttribute('aria-hidden');
  expect(panel.firstElementChild).toHaveStyle({ visibility: 'visible' });
  expect(screen.getByText('Hidden settings content')).toBeVisible();
});

test('Disclosure supports controlled mode, keepMounted={false}, and disabled state', () => {
  const onOpenChange = vi.fn();
  const { rerender } = render(
    <ThemeProvider>
      <Disclosure
        trigger="Details"
        isOpen={false}
        onOpenChange={onOpenChange}
        keepMounted={false}
      >
        <span>Panel body</span>
      </Disclosure>
    </ThemeProvider>
  );

  expect(screen.queryByText('Panel body')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Details' }));
  expect(onOpenChange).toHaveBeenCalledWith(true);
  // Controlled prop keeps it closed until parent updates.
  expect(screen.queryByText('Panel body')).toBeNull();

  rerender(
    <ThemeProvider>
      <Disclosure
        trigger="Details"
        isOpen={true}
        onOpenChange={onOpenChange}
        keepMounted={false}
      >
        <span>Panel body</span>
      </Disclosure>
    </ThemeProvider>
  );
  expect(screen.getByText('Panel body')).toBeInTheDocument();

  rerender(
    <ThemeProvider>
      <Disclosure trigger="Disabled" isDisabled defaultOpen={false}>
        <span>Locked body</span>
      </Disclosure>
    </ThemeProvider>
  );
  const disabledTrigger = screen.getByRole('button', { name: 'Disabled' });
  expect(disabledTrigger).toBeDisabled();
  fireEvent.click(disabledTrigger);
  expect(disabledTrigger).toHaveAttribute('aria-expanded', 'false');
});
