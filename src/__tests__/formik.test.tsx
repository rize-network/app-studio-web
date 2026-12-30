import React from 'react';
import renderer from './actRenderer.test-utils';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { Formik } from 'formik';
import { ThemeProvider } from 'app-studio';
import { FormikForm, FormikPassword, FormikRadio } from 'src/components/Formik';

afterEach(() => {
  cleanup();
});

test('renders Formik component', () => {
  render(<div>Formik</div>);
});

test('Formik matches snapshot', () => {
  const tree = renderer.create(<div>Formik</div>).toJSON();
  expect(tree).toMatchSnapshot();
});

test('FormikRadio stores the value of the option people pick', async () => {
  const onSubmit = vi.fn();
  render(
    <ThemeProvider>
      <Formik initialValues={{ plan: 'free' }} onSubmit={onSubmit}>
        {({ submitForm }) => (
          <FormikForm>
            <FormikRadio name="plan" value="free" label="Free" />
            <FormikRadio name="plan" value="team" label="Team" />
            <button type="button" onClick={submitForm}>
              Save
            </button>
          </FormikForm>
        )}
      </Formik>
    </ThemeProvider>
  );
  const [free, team] = screen.getAllByRole<HTMLInputElement>('radio');
  expect(free).toBeChecked();
  expect(team).not.toBeChecked();
  expect(free.name).toBe('plan');
  fireEvent.click(team);
  await waitFor(() => expect(team).toBeChecked());
  expect(free).not.toBeChecked();
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(onSubmit).toHaveBeenCalled());
  expect(onSubmit.mock.calls[0][0]).toEqual({ plan: 'team' });
});

test('FormikPassword exposes accessible visibility toggle button and preserves Formik state', async () => {
  const onSubmit = vi.fn();
  render(
    <ThemeProvider>
      <Formik initialValues={{ password: '' }} onSubmit={onSubmit}>
        <FormikForm>
          <FormikPassword
            name="password"
            type="password"
            label="Account password"
            showPasswordLabel="Show account password"
            hidePasswordLabel="Hide account password"
          />
        </FormikForm>
      </Formik>
    </ThemeProvider>
  );

  const input = screen.getByLabelText('Account password') as HTMLInputElement;
  const toggle = screen.getByRole('button', { name: 'Show account password' });
  expect(toggle).toHaveAttribute('type', 'button');
  expect(toggle).toHaveAttribute('aria-pressed', 'false');
  expect(input.type).toBe('password');

  fireEvent.change(input, { target: { value: 's3cr3t!' } });
  await waitFor(() => expect(input).toHaveValue('s3cr3t!'));

  fireEvent.click(toggle);
  expect(input.type).toBe('text');
  expect(toggle).toHaveAttribute('aria-label', 'Hide account password');
  expect(toggle).toHaveAttribute('aria-pressed', 'true');
  expect(onSubmit).not.toHaveBeenCalled();
});
