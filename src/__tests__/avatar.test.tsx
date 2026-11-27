import React from 'react';
import renderer from './actRenderer.test-utils';
import { Avatar } from 'src/components';

import { cleanup, fireEvent, render, screen } from '@testing-library/react';

afterEach(() => {
  cleanup();
});

test('renders Avatar component', () => {
  render(
    <Avatar src="https://d27jswm5an3efw.cloudfront.net/app/uploads/2019/07/insert-image-html.jpg" />
  );
  const AvatarElement = document.querySelector(
    '[data-role="avatar"]'
  ) as HTMLElement;
  expect(AvatarElement).toBeInTheDocument();
});

test('applies the correct CSS properties', () => {
  render(
    <Avatar src="https://d27jswm5an3efw.cloudfront.net/app/uploads/2019/07/insert-image-html.jpg" />
  );
  const AvatarElement = document.querySelector(
    '[data-role="avatar"]'
  ) as HTMLElement;

  expect(AvatarElement).toHaveStyle({
    borderRadius: '50%',
    borderWidth: '1px',
    borderStyle: 'solid',
  });
});

test('shows the fallback after a failed image and renders again for a new source', () => {
  const { container, rerender } = render(
    <Avatar src="/missing.png" fallback="AS" />
  );
  const firstImage = container.querySelector('img');
  expect(firstImage).toHaveAttribute('src', '/missing.png');
  fireEvent.error(firstImage!);
  expect(screen.getByText('AS')).toBeVisible();
  rerender(<Avatar src="/recover.png" fallback="AS" />);
  expect(container.querySelector('img')).toHaveAttribute('src', '/recover.png');
  expect(screen.queryByText('AS')).not.toBeInTheDocument();
});

test('Avatar to match snapshot', () => {
  const tree = renderer
    .create(
      <Avatar src="https://d27jswm5an3efw.cloudfront.net/app/uploads/2019/07/insert-image-html.jpg" />
    )
    .toJSON();
  expect(tree).toMatchSnapshot();
});
