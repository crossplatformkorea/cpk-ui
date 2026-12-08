import {useState, type ComponentProps} from 'react';
import {css} from 'kstyled';
import type {Meta, StoryObj} from '@storybook/react';

import {withThemeProvider} from '../../../../.storybook/decorators';
import {Checkbox, type CheckboxColor} from './Checkbox';
import {Typography} from '../Typography/Typography';
import EmailPreferences from './Checkbox.example';

const colors: CheckboxColor[] = [
  'primary',
  'success',
  'info',
  'warning',
  'danger',
  'secondary',
];

function InteractiveCheckbox(props: ComponentProps<typeof Checkbox>) {
  const [checked, setChecked] = useState(props.checked ?? false);

  return (
    <Checkbox
      {...props}
      checked={checked}
      onPress={() => {
        setChecked((value) => !value);
        props.onPress?.();
      }}
    />
  );
}

const meta = {
  title: 'Inputs/Checkbox',
  component: Checkbox,
  parameters: {
    docs: {
      description: {
        component:
          'A box the user checks or clears, with its text. Each checkbox is an independent yes or no, so use a list of them when several options can be chosen at once. Keep `checked` in state and flip it in `onPress`. For one choice out of several, use RadioGroup; for a setting that takes effect the moment it changes, use SwitchToggle.',
      },
      accessibility: [
        '- The pressable has the `checkbox` role. Its name is the `accessibilityLabel`, or the `text` when that is a string. With an element as `text`, or no text, give it an `accessibilityLabel`.',
        '- It reports whether it is checked and whether it is disabled. A disabled checkbox does not respond to presses.',
        '- The box and its text are one press target. The row is about 34 points tall at the `medium` size, and it takes presses above and below itself so that the target is 44 points tall. A checkbox without text takes them to 44 points wide as well. The size of the row is worked out from the box and the padding of `styles.container`, so a row made shorter there still has a 44 point target.',
        '- That target reaches into the space around the checkbox, also where a parent view wraps it tightly. A parent that clips its overflow cuts that part off.',
        '- On the web it is in the tab order unless it is disabled, and the Enter and Space keys press it.',
        '- The check mark fades and scales in with a spring. When the system asks for reduced motion, the mark changes at once.',
      ].join('\n'),
    },
  },
  argTypes: {
    color: {
      control: 'select',
      options: colors,
    },
    size: {
      control: 'radio',
      options: ['small', 'medium', 'large', 16, 20, 24, 32],
    },
    checked: {
      type: 'boolean',
    },
    direction: {
      control: 'radio',
      options: ['left', 'right'],
    },
  },
  args: {
    checked: false,
  },
  decorators: [withThemeProvider],
} satisfies Meta<typeof Checkbox>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * A list of independent choices. The checked topics live in your state, and
 * each `onPress` adds or removes one.
 */
export const Usage: Story = {
  render: () => <EmailPreferences />,
};

/** Change a control to see the checkbox respond. Press it to toggle it. */
export const Basic: Story = {
  render: (args) => <InteractiveCheckbox {...args} />,
  args: {
    color: 'primary',
    size: 'medium',
    text: 'Include prerelease builds',
    direction: 'right',
    checked: false,
    onPress: () => {},
  },
};

/**
 * The text before the box, with `direction="left"`. Use it when the boxes
 * should line up along the far edge of a row.
 */
export const WithLeftText: Story = {
  render: (args) => <InteractiveCheckbox {...args} />,
  args: {
    color: 'primary',
    size: 'medium',
    text: 'Set as default channel',
    direction: 'left',
    checked: false,
    onPress: () => {},
  },
};

/**
 * An element as the text, here in bold. An element gives the checkbox no
 * name, so an application passes `accessibilityLabel` with it.
 */
export const WithCustomElement: Story = {
  render: (args) => <InteractiveCheckbox {...args} />,
  args: {
    color: 'success',
    size: 'large',
    text: (
      <Typography.Body2
        style={css`
          font-weight: bold;
        `}
      >
        Notify release managers
      </Typography.Body2>
    ),
    direction: 'right',
    checked: true,
    onPress: () => {},
  },
};
