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
});
