import React, { useState } from 'react';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import {
  ResponsiveProvider,
  ThemeProvider,
  WindowSizeProvider,
} from 'app-studio';
import { ActionSheet } from 'src/components/ActionSheet/ActionSheet';
import { Button } from 'src/components/Button/Button';
import { ContextMenu } from 'src/components/ContextMenu/ContextMenu';
import { Drawer } from 'src/components/Drawer/Drawer';
import { DropdownMenu } from 'src/components/DropdownMenu/DropdownMenu';
import { Menubar } from 'src/components/Menubar/Menubar';
import { Modal } from 'src/components/Modal/Modal';
import { Radio, RadioGroup } from 'src/components/Form/Radio';

// jsdom does not know which key or button gave the focus: here, always a key.
const matches = Element.prototype.matches;
beforeAll(() => {
  Element.prototype.matches = function (selector: string) {
    return selector === ':focus-visible'
      ? this === document.activeElement && this !== document.body
      : matches.call(this, selector);
  };
});
afterAll(() => {
  Element.prototype.matches = matches;
});
afterEach(cleanup);

const show = (node: React.ReactNode) =>
  render(
    <WindowSizeProvider>
      <ResponsiveProvider>
        <ThemeProvider>{node}</ThemeProvider>
      </ResponsiveProvider>
    </WindowSizeProvider>
  );
const key = (name: string, init = {}) =>
  fireEvent.keyDown(document.activeElement ?? document.body, {
    key: name,
    ...init,
  });
const item = (name: string) => screen.getByRole('menuitem', { name });
/** As a keyboard does it: the focus first, then the click of Enter. */
const press = (name: string) => {
  const button = screen.getByRole('button', { name });
  act(() => button.focus());
  fireEvent.click(button);
  return button;
};

describe('DropdownMenu', () => {
  const setup = () => {
    const onEdit = vi.fn();
    const onMail = vi.fn();
    show(
      <DropdownMenu
        trigger={<Button>Options</Button>}
        items={[
          { id: 'edit', label: 'Edit', onClick: onEdit },
          { id: 'line', label: '', divider: true },
          { id: 'off', label: 'Archive', disabled: true },
          {
            id: 'share',
            label: 'Share',
            items: [
              { id: 'link', label: 'Copy link' },
              {
                id: 'send',
                label: 'Send',
                items: [{ id: 'mail', label: 'Mail', onClick: onMail }],
              },
            ],
          },
          { id: 'delete', label: 'Delete' },
        ]}
      />
    );
    return { onEdit, onMail };
  };

  it('says what its button opens', () => {
    setup();
    const button = screen.getByRole('button', { name: 'Options' });
    expect(button).toHaveAttribute('aria-haspopup', 'menu');
    expect(button).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(button.getAttribute('aria-controls')).toBe(
      screen.getByRole('menu').id
    );
  });

  it('is a button itself around a trigger that is not one', () => {
    show(
      <DropdownMenu
        trigger={<span>More</span>}
        items={[{ id: 'a', label: 'First' }]}
      />
    );
    const button = screen.getByRole('button', { name: 'More' });
    act(() => button.focus());
    key('Enter');
    expect(screen.getByRole('menu')).toBeInTheDocument();
  });

  it('moves with the arrows, skips what is off, and goes around', () => {
    setup();
    press('Options');
    expect(item('Edit')).toHaveFocus();
    key('ArrowDown');
    expect(item('Share')).toHaveFocus();
    key('End');
    expect(item('Delete')).toHaveFocus();
    key('ArrowDown');
    expect(item('Edit')).toHaveFocus();
    key('ArrowUp');
    expect(item('Delete')).toHaveFocus();
    key('s');
    expect(item('Share')).toHaveFocus();
  });

  it('opens submenus on the right, comes back on the left, at any depth', async () => {
    const { onMail } = setup();
    press('Options');
    key('s');
    key('ArrowRight');
    await waitFor(() => expect(item('Copy link')).toHaveFocus());
    key('ArrowDown');
    key('ArrowRight');
    await waitFor(() => expect(item('Mail')).toHaveFocus());
    key('ArrowLeft');
    expect(document.activeElement).toHaveTextContent('Send');
    expect(item('Copy link')).toBeInTheDocument();
    key('ArrowRight');
    await waitFor(() => expect(item('Mail')).toHaveFocus());
    key('Enter');
    expect(onMail).toHaveBeenCalledTimes(1);
    await waitFor(() =>
      expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    );
  });

  it('runs the action and gives the focus back', () => {
    const { onEdit } = setup();
    const button = press('Options');
    key('Enter');
    expect(onEdit).toHaveBeenCalledTimes(1);
    expect(button).toHaveFocus();
    press('Options');
    key('Escape');
    expect(button).toHaveFocus();
  });

  it('closes when another menu is opened', () => {
    show(
      <>
        <DropdownMenu
          trigger={<Button>One</Button>}
          items={[{ id: 'a', label: 'First' }]}
        />
        <DropdownMenu
          trigger={<Button>Two</Button>}
          items={[{ id: 'b', label: 'Second' }]}
        />
      </>
    );
    const [one, two] = screen.getAllByRole('button');
    fireEvent.click(one);
    fireEvent.mouseDown(two);
    fireEvent.click(two);
    expect(one).toHaveAttribute('aria-expanded', 'false');
    expect(two).toHaveAttribute('aria-expanded', 'true');
  });
});

describe('ContextMenu', () => {
  it('takes the focus, moves with the arrows and gives it back', async () => {
    const onClick = vi.fn();
    show(
      <ContextMenu
        items={[
          { id: 'copy', label: 'Copy' },
          {
            id: 'more',
            label: 'More',
            items: [{ id: 'print', label: 'Print', onClick }],
          },
        ]}
      >
        <button type="button">File</button>
      </ContextMenu>
    );
    const file = screen.getByRole('button', { name: 'File' });
    act(() => file.focus());
    fireEvent.contextMenu(file);
    expect(screen.getByRole('menu').contains(document.activeElement)).toBe(
      true
    );
    key('Home');
    expect(item('Copy')).toHaveFocus();
    key('ArrowDown');
    key('ArrowRight');
    await waitFor(() => expect(item('Print')).toHaveFocus());
    key(' ');
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(file).toHaveFocus();
  });
});

describe('Menubar', () => {
  const setup = () => {
    const onNew = vi.fn();
    const onHelp = vi.fn();
    show(
      <Menubar
        items={[
          {
            id: 'file',
            label: 'File',
            items: [
              { id: 'new', label: 'New', onClick: onNew },
              { id: 'open', label: 'Open' },
            ],
          },
          {
            id: 'edit',
            label: 'Edit',
            items: [{ id: 'undo', label: 'Undo' }],
          },
          { id: 'help', label: 'Help', onClick: onHelp },
        ]}
      />
    );
    return { onNew, onHelp, triggers: screen.getAllByRole('menuitem') };
  };

  it('is one stop for Tab, and the arrows move in it', () => {
    const { triggers, onHelp } = setup();
    expect(triggers.map((trigger) => trigger.tabIndex)).toEqual([0, -1, -1]);
    act(() => triggers[0].focus());
    key('ArrowLeft');
    expect(triggers[2]).toHaveFocus();
    expect(triggers[2]).not.toHaveAttribute('aria-haspopup');
    key('Enter');
    expect(onHelp).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('opens with the down arrow and goes on to the next menu', async () => {
    const { triggers, onNew } = setup();
    act(() => triggers[0].focus());
    key('ArrowDown');
    expect(item('New')).toHaveFocus();
    key('ArrowRight');
    expect(item('Undo')).toHaveFocus();
    expect(triggers[0]).toHaveAttribute('aria-expanded', 'false');
    key('ArrowLeft');
    await waitFor(() => expect(item('New')).toHaveFocus());
    key('Enter');
    expect(onNew).toHaveBeenCalledTimes(1);
    expect(triggers[0]).toHaveFocus();
    expect(triggers[0]).toHaveAttribute('aria-expanded', 'false');
  });
});

describe('dialogs', () => {
  it('Modal and Drawer are named after their header and keep the focus', () => {
    const Both = () => {
      const [open, setOpen] = useState<'modal' | 'drawer' | null>(null);
      const close = () => setOpen(null);
      return (
        <>
          <button type="button" onClick={() => setOpen('modal')}>
            Open the modal
          </button>
          <button type="button" onClick={() => setOpen('drawer')}>
            Open the drawer
          </button>
          <Modal.Overlay isOpen={open === 'modal'} onClose={close}>
            <Modal.Container>
              <Modal.Header onClose={close}>Delete the page</Modal.Header>
            </Modal.Container>
          </Modal.Overlay>
          <Drawer isOpen={open === 'drawer'} onClose={close}>
            <Drawer.Header onClose={close}>Filters</Drawer.Header>
            <Drawer.Body>
              <input aria-label="Price" />
            </Drawer.Body>
          </Drawer>
        </>
      );
    };
    show(<Both />);
    const modalButton = press('Open the modal');
    expect(
      screen.getByRole('dialog', { name: 'Delete the page' })
    ).toContainElement(document.activeElement as HTMLElement);
    key('Escape');
    expect(modalButton).toHaveFocus();

    const drawerButton = press('Open the drawer');
    const drawer = screen.getByRole('dialog', { name: 'Filters' });
    expect(drawer).toContainElement(document.activeElement as HTMLElement);
    act(() => screen.getByLabelText('Price').focus());
    key('Tab');
    expect(screen.getByRole('button', { name: 'Close drawer' })).toHaveFocus();
    key('Tab', { shiftKey: true });
    expect(screen.getByLabelText('Price')).toHaveFocus();
    key('Escape');
    expect(drawerButton).toHaveFocus();
  });

  it('ActionSheet is made of buttons', () => {
    const onPress = vi.fn();
    const Sheet = () => {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            Photo
          </button>
          <ActionSheet
            isOpen={open}
            onOpenChange={setOpen}
            onClose={() => setOpen(false)}
            title="Change the photo"
            showCancel
            items={[
              { id: 'take', label: 'Take a photo', onPress },
              { id: 'pick', label: 'Pick one', disabled: true },
            ]}
          />
        </>
      );
    };
    show(<Sheet />);
    const opener = press('Photo');
    expect(
      screen.getByRole('dialog', { name: 'Change the photo' })
    ).toBeInTheDocument();
    const take = screen.getByRole('button', { name: 'Take a photo' });
    expect(take).toHaveFocus();
    expect(screen.getByRole('button', { name: 'Pick one' })).toBeDisabled();
    key('Tab', { shiftKey: true });
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus();
    fireEvent.click(take);
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(opener).toHaveFocus();
  });
});

describe('Radio', () => {
  it('shows the choice of the parent, even when it refuses one', () => {
    show(
      <>
        <Radio name="plan" value="a" label="Free" isChecked />
        <Radio name="plan" value="b" label="Pro" isChecked={false} />
      </>
    );
    fireEvent.click(screen.getByLabelText('Pro'));
    expect(screen.getByLabelText('Free')).toBeChecked();
    expect(screen.getByLabelText('Pro')).not.toBeChecked();
  });

  it('keeps one choice among radios of the same name', () => {
    show(
      <>
        <Radio name="size" value="s" label="Small" defaultIsSelected />
        <Radio name="size" value="l" label="Large" />
        <Radio name="color" value="r" label="Red" defaultIsSelected />
      </>
    );
    fireEvent.click(screen.getByLabelText('Large'));
    expect(screen.getByLabelText('Large')).toBeChecked();
    expect(screen.getByLabelText('Small')).not.toBeChecked();
    expect(screen.getByLabelText('Red')).toBeChecked();
  });

  it('a group without a name still groups its radios', () => {
    show(
      <RadioGroup label="Plan">
        <Radio value="a" label="Free" />
        <Radio value="b" label="Pro" />
      </RadioGroup>
    );
    const names = screen
      .getAllByRole('radio')
      .map((radio) => (radio as HTMLInputElement).name);
    expect(names[0]).toBeTruthy();
    expect(names[1]).toBe(names[0]);
  });
});
