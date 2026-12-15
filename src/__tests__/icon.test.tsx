import React from 'react';
import renderer from './actRenderer.test-utils';
import {
  Icon,
  WarningIcon,
  clearRegisteredIcons,
  registerIconLoader,
  registerIcons,
} from 'src/components/Icon/Icon';
import { Search, Sparkles } from 'lucide-react';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { vi } from 'vitest';

afterEach(() => {
  clearRegisteredIcons();
  cleanup();
});

test('renders Icon component synchronously for named icon exports', () => {
  const { container } = render(<WarningIcon size={24} />);
  const svg = container.querySelector('svg');
  expect(svg).toBeInTheDocument();
  expect(svg).toHaveAttribute('width', '24');
});

test('Icon with different sizes', () => {
  const { container } = render(<WarningIcon size={32} />);
  const svg = container.querySelector('svg');
  expect(svg).toHaveAttribute('width', '32');
});

test('Icon renders explicit component via icon prop without dynamicIconImports', () => {
  const { container } = render(
    <Icon icon={Sparkles} size={20} color="theme-primary" />
  );
  const svg = container.querySelector('svg');
  expect(svg).toBeInTheDocument();
  expect(svg).toHaveAttribute('width', '20');
});

test('Icon resolves registered icon maps via registerIcons and per-instance icons prop', () => {
  registerIcons({ Search });
  const { container, rerender } = render(<Icon name="search" size={18} />);
  expect(container.querySelector('svg')).toBeInTheDocument();

  // PascalCase / camelCase names normalize to kebab-case cleanly
  const CustomBadge: React.FC<{ size?: number | string }> = ({ size }) => (
    <svg data-testid="custom-badge" width={size} height={size} />
  );
  registerIcons({ CustomBadge });
  rerender(<Icon name="custom-badge" size={16} />);
  expect(screen.getByTestId('custom-badge')).toBeInTheDocument();

  // Per-instance icons prop resolves without global registration
  rerender(<Icon name="sparkles" icons={{ sparkles: Sparkles }} size={22} />);
  expect(container.querySelector('svg')).toHaveAttribute('width', '22');
});

test('Icon supports optional registerIconLoader and falls back cleanly when unregistered', async () => {
  const { container } = render(
    <Icon name="unregistered-icon" fallback={<span data-testid="fallback" />} />
  );
  expect(screen.getByTestId('fallback')).toBeInTheDocument();
  expect(container.querySelector('svg')).toBeNull();

  const loader = vi.fn(async (name: string) =>
    name === 'sparkles' ? Sparkles : undefined
  );
  registerIconLoader(loader);
  render(<Icon name="sparkles" size={16} />);
  await waitFor(() => expect(loader).toHaveBeenCalledWith('sparkles'));
});

test('Icon matches snapshot', () => {
  const tree = renderer.create(<WarningIcon size={24} />).toJSON();
  expect(tree).toMatchSnapshot();
});
