// Import necessary libraries and components
import React from 'react';
import renderer from './actRenderer.test-utils';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Shape } from 'src/components/ToggleGroup/ToggleGroup/ToggleGroup.type';
import { ToggleGroup } from 'src/components/ToggleGroup/ToggleGroup';
import { Text } from 'app-studio';

// Additional info (mocked for testing if not imported)
export const ToggleGroupShapes: Record<Shape, number | string> = {
  square: '0px',
  rounded: '4px',
  pill: '24px',
};

const items = [
  { id: 'B', value: <Text>B</Text> },
  { id: 'C', value: <Text>C</Text>, isActive: true },
  { id: 'D', value: <Text>D</Text>, isDisabled: true },
];

// Test setup and teardown
afterEach(cleanup);

// Test cases
describe('ToggleGroup Component', () => {
  // Basic Rendering
  test('renders ToggleGroup component', () => {
    render(<ToggleGroup items={items} />);
    const ToggleGroupElement = screen.getByRole('group');
    expect(ToggleGroupElement).toBeInTheDocument();
  });

  test('ToggleGroup to match snapshot', () => {
    const tree = renderer.create(<ToggleGroup items={items} />).toJSON();
    expect(tree).toMatchSnapshot();
  });

  test('each item is a button that says if it is on, and one that starts on can be turned off', () => {
    const onToggleChange = vi.fn();
    const { rerender } = render(
      <ToggleGroup items={items} onToggleChange={onToggleChange} />
    );
    const button = (name: string) => screen.getByRole('button', { name });
    expect(button('B')).toHaveAttribute('aria-pressed', 'false');
    expect(button('C')).toHaveAttribute('aria-pressed', 'true');
    expect(button('D')).toBeDisabled();

    fireEvent.click(button('C'));
    expect(onToggleChange).toHaveBeenLastCalledWith([]);
    expect(button('C')).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(button('B'));
    expect(onToggleChange).toHaveBeenLastCalledWith(['B']);
    expect(onToggleChange).toHaveBeenCalledTimes(2);

    // The parent keeps the last word.
    rerender(
      <ToggleGroup
        items={items.map((item) => ({ ...item, isActive: item.id === 'D' }))}
      />
    );
    expect(button('B')).toHaveAttribute('aria-pressed', 'false');
    expect(button('D')).toHaveAttribute('aria-pressed', 'true');
  });

  test('segmented variant renders pill track with single-select switching and optional allowDeselect', () => {
    const onToggleChange = vi.fn();
    const segmentedItems = [
      { id: 'grid', value: 'Grid', isActive: true },
      { id: 'list', value: 'List' },
      { id: 'off', value: 'Locked', isDisabled: true },
    ];

    const { rerender } = render(
      <ToggleGroup
        variant="segmented"
        items={segmentedItems}
        onToggleChange={onToggleChange}
      />
    );

    const group = screen.getByRole('group');
    expect(group).toHaveAttribute('data-variant', 'segmented');
    const grid = screen.getByRole('button', { name: 'Grid' });
    const list = screen.getByRole('button', { name: 'List' });
    const locked = screen.getByRole('button', { name: 'Locked' });

    expect(grid).toHaveAttribute('aria-pressed', 'true');
    expect(list).toHaveAttribute('aria-pressed', 'false');
    expect(locked).toBeDisabled();

    // Active segmented item does not deselect by default.
    fireEvent.click(grid);
    expect(grid).toHaveAttribute('aria-pressed', 'true');
    expect(onToggleChange).not.toHaveBeenCalled();

    // Selecting another option switches exclusively.
    fireEvent.click(list);
    expect(onToggleChange).toHaveBeenLastCalledWith(['list']);
    expect(grid).toHaveAttribute('aria-pressed', 'false');
    expect(list).toHaveAttribute('aria-pressed', 'true');

    // allowDeselect enables clearing the active segment.
    rerender(
      <ToggleGroup
        variant="segmented"
        allowDeselect
        items={segmentedItems}
        onToggleChange={onToggleChange}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Grid' }));
    expect(onToggleChange).toHaveBeenLastCalledWith(['grid']);
    fireEvent.click(screen.getByRole('button', { name: 'Grid' }));
    expect(onToggleChange).toHaveBeenLastCalledWith([]);
  });
});
