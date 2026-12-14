import React from 'react';
import renderer from './actRenderer.test-utils';
import { Modal } from 'src/components/Modal/Modal';

import userEvent from '@testing-library/user-event';
import { cleanup, render, screen, waitFor } from '@testing-library/react';

afterEach(() => {
  cleanup();
});

test('Modal Overlay renders without errors when isOpen prop is true', () => {
  render(
    <Modal.Overlay isOpen={true} onClose={() => {}}>
      <div>Modal Content</div>
    </Modal.Overlay>
  );
});

// test('Modal Overlay applies correct default styles', () => {
//   render(
//     <Modal.Overlay isOpen={true} onClose={() => {}}>
//       Modal Content
//     </Modal.Overlay>
//   );
//   const modalOverlay = screen.getByText('Modal Content');
//   expect(modalOverlay).toHaveStyle('height: 100vh');
//   expect(modalOverlay).toHaveStyle('width: 100vw');
// });

// test('Modal Overlay applies custom styles using props spread', () => {
//   render(
//     <Modal.Overlay isOpen={true} onClose={() => {}} color="color-red">
//       Modal Content
//     </Modal.Overlay>
//   );
//   const modalOverlay = screen.getByText('Modal Content');
//   expect(modalOverlay).toHaveClass('color: red');
// });

test('Modal Overlay to match snapshot', () => {
  const tree = renderer
    .create(
      <Modal.Overlay
        isOpen={true}
        onClose={() => {}}
        blur={5}
        position="top"
        isClosePrevented
      >
        <Modal.Container>Modal Content</Modal.Container>
      </Modal.Overlay>
    )
    .toJSON();
  expect(tree).toMatchSnapshot();
});

test('focus enters the dialog, cycles within it and returns to the opener', async () => {
  const user = userEvent.setup();
  function Example() {
    const [open, setOpen] = React.useState(false);
    return (
      <>
        <button onClick={() => setOpen(true)}>Open</button>
        <Modal.Overlay
          isOpen={open}
          onClose={() => setOpen(false)}
          aria-label="Settings"
        >
          <Modal.Container>
            <button>First</button>
            <button>Last</button>
          </Modal.Container>
        </Modal.Overlay>
      </>
    );
  }
  render(<Example />);
  await user.click(screen.getByRole('button', { name: 'Open' }));
  await waitFor(() =>
    expect(screen.getByRole('dialog', { name: 'Settings' })).toBeVisible()
  );
  expect(screen.getByRole('button', { name: 'First' })).toHaveFocus();
  await user.tab({ shift: true });
  expect(screen.getByRole('button', { name: 'Last' })).toHaveFocus();
  await user.keyboard('{Escape}');
  expect(screen.getByRole('button', { name: 'Open' })).toHaveFocus();
});
