import React, { useState } from 'react';
import { Formik } from 'formik';
import { Horizontal, Text, Vertical, View } from 'app-studio';
import { Mail } from 'lucide-react';
import { Button } from 'src/components/Button/Button';
import { ColorPicker } from 'src/components/ColorPicker/ColorPicker';
import { DropZone } from 'src/components/DropZone/DropZone';
import { EmojiPicker } from 'src/components/EmojiPicker/EmojiPicker';
import { Checkbox } from 'src/components/Form/Checkbox/Checkbox';
import { ColorInput } from 'src/components/Form/ColorInput/ColorInput';
import { ComboBox } from 'src/components/Form/ComboBox/ComboBox';
import { CountryPicker } from 'src/components/Form/CountryPicker/CountryPicker';
import { DatePicker } from 'src/components/Form/DatePicker/DatePicker';
import { Password } from 'src/components/Form/Password/Password';
import { Radio } from 'src/components/Form/Radio/Radio';
import { RadioGroup } from 'src/components/Form/Radio/RadioGroup';
import { Select } from 'src/components/Form/Select/Select';
import { Selector } from 'src/components/Form/Selector/Selector';
import { Switch } from 'src/components/Form/Switch/Switch';
import { TagInput } from 'src/components/Form/TagInput/TagInput';
import { TextArea } from 'src/components/Form/TextArea/TextArea';
import { TextField } from 'src/components/Form/TextField/TextField';
import {
  FormikForm,
  FormikPassword,
  FormikTextField,
} from 'src/components/Formik';
import { IconPicker } from 'src/components/IconPicker/IconPicker';
import { OTPInput } from 'src/components/OTPInput/OTPInput';
import { Slider } from 'src/components/Slider/Slider';
import { Uploader } from 'src/components/Uploader/Uploader';

const Field = ({ children }: { children: React.ReactNode }) => (
  <View width="100%" maxWidth={280}>
    {children}
  </View>
);

function TextFieldDemo() {
  const [email, setEmail] = useState('ada@example');
  const invalid = !/^\S+@\S+\.\S+$/.test(email);
  return (
    <Field>
      <TextField
        label="Email"
        value={email}
        onChange={setEmail}
        left={<Mail size={16} />}
        error={invalid ? 'Add the end of the address, like .com' : undefined}
        helperText={invalid ? undefined : 'Looks good.'}
      />
    </Field>
  );
}

const TextAreaDemo = () => (
  <Field>
    <TextArea
      label="Release notes"
      rows={3}
      defaultValue="Charts now fit their container."
    />
  </Field>
);

const PasswordDemo = () => (
  <Field>
    <Password label="Password" defaultValue="correct horse" />
  </Field>
);

function OTPInputDemo() {
  const [done, setDone] = useState(false);
  return (
    <Vertical gap={8} alignItems="center">
      <OTPInput
        label="Code"
        length={4}
        gap={8}
        onChange={() => setDone(false)}
        onComplete={() => setDone(true)}
      />
      <Text fontSize={13} color="color-gray-600" role="status">
        {done ? 'Code complete' : 'Type or paste four digits'}
      </Text>
    </Vertical>
  );
}

function CheckboxDemo() {
  const [items, setItems] = useState([true, false]);
  const all = items.every(Boolean);
  return (
    <Vertical gap={10}>
      <Checkbox
        label="All notifications"
        isChecked={all}
        isIndeterminate={!all && items.some(Boolean)}
        onChange={(value) => setItems([value, value])}
      />
      {['Mentions', 'Replies'].map((label, index) => (
        <View key={label} paddingLeft={24}>
          <Checkbox
            label={label}
            isChecked={items[index]}
            onChange={(value) =>
              setItems(items.map((item, i) => (i === index ? value : item)))
            }
          />
        </View>
      ))}
    </Vertical>
  );
}

const RadioDemo = () => (
  <RadioGroup label="Plan" name="showcase-plan" defaultValue="team">
    <Radio value="solo" label="Solo" />
    <Radio value="team" label="Team" />
    <Radio value="company" label="Company" />
  </RadioGroup>
);

function SwitchDemo() {
  const [checked, setChecked] = useState(true);
  return (
    <Switch
      label="Weekly summary"
      isChecked={checked}
      onChange={setChecked}
      description={checked ? 'Sent on Mondays' : 'Not sent'}
    />
  );
}

function SelectDemo() {
  const [value, setValue] = useState<string | string[]>('paris');
  return (
    <Field>
      <Select
        label="Office"
        value={value}
        onChange={setValue}
        options={[
          { label: 'Paris', value: 'paris' },
          { label: 'Dakar', value: 'dakar' },
          { label: 'Montréal', value: 'montreal' },
        ]}
      />
    </Field>
  );
}

const ComboBoxDemo = () => (
  <Field>
    <ComboBox
      label="Framework"
      placeholder="Choose one"
      searchPlaceholder="Search frameworks"
      searchEnabled
      items={['Vite', 'Next.js', 'Remix', 'Astro', 'Expo'].map((label) => ({
        label,
        value: label.toLowerCase(),
      }))}
    />
  </Field>
);

const SelectorDemo = () => (
  <Field>
    <Selector
      label="Density"
      defaultValue="cozy"
      options={[
        { label: 'Compact', value: 'compact' },
        { label: 'Cozy', value: 'cozy' },
        { label: 'Roomy', value: 'roomy' },
      ]}
    />
  </Field>
);

function SliderDemo() {
  const [value, setValue] = useState(64);
  return (
    <Field>
      <Slider
        label="Volume"
        ariaLabel="Volume"
        value={value}
        onChange={setValue}
        showValue
      />
    </Field>
  );
}

const DatePickerDemo = () => (
  <Field>
    <DatePicker label="Launch day" defaultValue="2027-01-15" />
  </Field>
);

const CountryPickerDemo = () => (
  <Field>
    <CountryPicker label="Country" placeholder="Choose a country" />
  </Field>
);

const ColorPickerDemo = () => (
  <Field>
    <ColorPicker label="Accent" defaultValue="#2563eb" />
  </Field>
);

const ColorInputDemo = () => (
  <Field>
    <ColorInput label="Brand color" defaultValue="#0f766e" />
  </Field>
);

function EmojiPickerDemo() {
  const [emoji, setEmoji] = useState('🎉');
  return (
    <Field>
      <EmojiPicker label="Reaction" value={emoji} onChange={setEmoji} />
    </Field>
  );
}

const IconPickerDemo = () => (
  <Field>
    <IconPicker label="Icon" placeholder="Choose an icon" />
  </Field>
);

const TagInputDemo = () => (
  <Field>
    <TagInput
      label="Topics"
      defaultTags={['react', 'design']}
      placeholder="Add a topic"
    />
  </Field>
);

const UploaderDemo = () => (
  <Field>
    <Uploader text="Choose an image" accept="image/*" />
  </Field>
);

const DropZoneDemo = () => (
  <Field>
    <DropZone text="Drop files here" multiple />
  </Field>
);

function FormikDemo() {
  const [sent, setSent] = useState('');
  return (
    <Formik
      initialValues={{ name: '', password: '' }}
      validate={(values) => ({
        ...(values.name ? {} : { name: 'Enter your name' }),
        ...(values.password.length >= 8
          ? {}
          : { password: 'Use 8 characters or more' }),
      })}
      onSubmit={(values) => setSent(`Welcome, ${values.name}`)}
    >
      {({ handleSubmit }) => (
        <FormikForm>
          <Vertical gap={12} width={260} maxWidth="100%">
            <FormikTextField name="name" label="Name" />
            <FormikPassword name="password" label="Password" />
            <Horizontal gap={12} alignItems="center">
              <Button isAuto size="sm" onClick={() => handleSubmit()}>
                Create account
              </Button>
              <Text fontSize={13} role="status">
                {sent}
              </Text>
            </Horizontal>
          </Vertical>
        </FormikForm>
      )}
    </Formik>
  );
}

export const demos: Record<string, React.ComponentType> = {
  TextField: TextFieldDemo,
  TextArea: TextAreaDemo,
  Password: PasswordDemo,
  OTPInput: OTPInputDemo,
  Checkbox: CheckboxDemo,
  Radio: RadioDemo,
  Switch: SwitchDemo,
  Select: SelectDemo,
  ComboBox: ComboBoxDemo,
  Selector: SelectorDemo,
  Slider: SliderDemo,
  DatePicker: DatePickerDemo,
  CountryPicker: CountryPickerDemo,
  ColorPicker: ColorPickerDemo,
  ColorInput: ColorInputDemo,
  EmojiPicker: EmojiPickerDemo,
  IconPicker: IconPickerDemo,
  TagInput: TagInputDemo,
  Uploader: UploaderDemo,
  DropZone: DropZoneDemo,
  Formik: FormikDemo,
};
