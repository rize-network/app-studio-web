import React from 'react';
import renderer from './actRenderer.test-utils';
import { Tabs } from 'src/components';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

afterEach(() => {
  cleanup();
});

test('only the active tab content is mounted by default', () => {
  const tabs = [
    { title: 'One', value: 'one', content: 'First pane' },
    { title: 'Two', value: 'two', content: 'Second pane' },
  ];
  render(<Tabs tabs={tabs} />);
  expect(screen.getByText('First pane')).toBeInTheDocument();
  expect(screen.queryByText('Second pane')).not.toBeInTheDocument();
});

test('keepMounted mounts every pane and hides the inactive ones', () => {
  const tabs = [
    { title: 'One', value: 'one', content: 'First pane' },
    { title: 'Two', value: 'two', content: 'Second pane' },
  ];
  render(<Tabs tabs={tabs} keepMounted />);
  expect(screen.getByText('First pane')).toBeVisible();
  const second = screen.getByText('Second pane');
  expect(second).toBeInTheDocument();
  expect(second).not.toBeVisible();
});

test('renders Tabs component', () => {
  const tabs = [{ value: 'tab1', label: 'Tab 1', content: 'Content 1' }];
  const { container } = render(<Tabs tabs={tabs} />);
  expect(container).toBeInTheDocument();
});

test('keyboard moves selection and focus between labelled data tabs', async () => {
  const user = userEvent.setup();
  const tabs = [
    { value: 'one', label: 'One', content: 'First pane' },
    { value: 'two', label: 'Two', content: 'Second pane' },
  ];
  const onTabChange = vi.fn();
  const { rerender } = render(
    <Tabs
      tabs={tabs}
      defaultValue="one"
      aria-label="Account"
      onTabChange={onTabChange}
    />
  );
  expect(screen.getByRole('tablist', { name: 'Account' })).toBeVisible();
  const first = screen.getByRole('tab', { name: 'One', selected: true });
  await user.tab();
  expect(first).toHaveFocus();
  await user.keyboard('{ArrowRight}');
  const second = screen.getByRole('tab', { name: 'Two', selected: true });
  expect(second).toHaveFocus();
  expect(onTabChange).toHaveBeenCalledWith(tabs[1]);
  const panel = screen.getByRole('tabpanel', { name: 'Two' });
  expect(second).toHaveAttribute('aria-controls', panel.id);
  expect(panel).toHaveTextContent('Second pane');

  rerender(
    <Tabs
      tabs={[tabs[0], { ...tabs[1], content: 'Updated pane' }]}
      defaultValue="one"
    />
  );
  expect(screen.getByRole('tabpanel', { name: 'Two' })).toHaveTextContent(
    'Updated pane'
  );
  await user.keyboard('{ArrowRight}');
  expect(first).toHaveFocus();
  expect(first).toHaveAttribute('aria-selected', 'true');
});

test('compound tabs skip disabled triggers and expose the controlled selection', async () => {
  const user = userEvent.setup();
  function ControlledTabs() {
    const [value, setValue] = React.useState<string | number>('one');
    return (
      <Tabs value={value} onValueChange={setValue}>
        <Tabs.List aria-label="Sections">
          <Tabs.Trigger value="one">One</Tabs.Trigger>
          <Tabs.Trigger value="two" disabled>
            Two
          </Tabs.Trigger>
          <Tabs.Trigger value="three">Three</Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value="one">First pane</Tabs.Content>
        <Tabs.Content value="two">Second pane</Tabs.Content>
        <Tabs.Content value="three">Third pane</Tabs.Content>
      </Tabs>
    );
  }

  render(<ControlledTabs />);
  await user.tab();
  await user.keyboard('{ArrowRight}');
  const last = screen.getByRole('tab', { name: 'Three', selected: true });
  expect(last).toHaveFocus();
  expect(screen.getByRole('tab', { name: 'Two' })).toHaveAttribute(
    'aria-disabled',
    'true'
  );
  expect(screen.getByRole('tabpanel', { name: 'Three' })).toHaveTextContent(
    'Third pane'
  );
  await user.keyboard('{Home}');
  expect(
    screen.getByRole('tab', { name: 'One', selected: true })
  ).toHaveFocus();
  await user.keyboard('{End}');
  expect(last).toHaveFocus();
  await user.tab();
  expect(screen.getByRole('tabpanel', { name: 'Three' })).toHaveFocus();
});

test('Tabs matches snapshot', () => {
  const tabs = [{ value: 'tab1', label: 'Tab 1', content: 'Content 1' }];
  const tree = renderer.create(<Tabs tabs={tabs} />).toJSON();
  expect(tree).toMatchSnapshot();
});
