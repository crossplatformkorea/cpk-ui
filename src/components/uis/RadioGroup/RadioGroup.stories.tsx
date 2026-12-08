import {useState} from 'react';
import type {Meta, StoryObj} from '@storybook/react';

import {withThemeProvider} from '../../../../.storybook/decorators';
import {type RadioButtonType, RadioGroup} from './RadioGroup';
import DeliverySpeed from './RadioGroup.example';

const meta = {
  title: 'Inputs/RadioGroup',
  component: RadioGroup,
  parameters: {
    docs: {
      description: {
        component:
          'A set of radio buttons built from a list of values, with an optional title, for choosing exactly one. Keep `selectedValue` in state and update it in `selectValue`. Use it for two to about five options that should all stay visible; for a longer list use Select, and for switching between views use SegmentedControl. When each option needs its own layout, compose RadioButton yourself.',
      },
      accessibility: [
        '- Each option is a pressable with the `radio` role. Its name is its entry in `labels`; an option without a label has no name.',
        '- Each option reports whether it is checked and whether it is disabled.',
        '- The view around the options has the `radiogroup` role. Its name is the `accessibilityLabel`, or the `title`. A group with neither has no name, so pass an `accessibilityLabel` when there is no title.',
        '- On the web every enabled option is a tab stop, and the Enter and Space keys select it. The arrow keys do not move between options.',
        '- An option is about 34 points tall at the `medium` size, and it takes presses above and below itself so that its target is 44 points tall.',
        '- That target reaches into the space around the option, past the edge of the group as well. A parent that clips its overflow cuts that part off.',
        '- A newly selected circle confirms with a short pop. It stays still when the system asks for reduced motion.',
      ].join('\n'),
    },
  },
  argTypes: {
    type: {
      control: 'select',
      options: [
        'danger',
        'info',
        'primary',
        'light',
        'secondary',
        'success',
        'warning',
      ] as RadioButtonType[],
    },
    size: {
      control: 'radio',
      options: ['small', 'medium', 'large', 16, 20, 24, 32],
    },
    disabled: {
      control: 'boolean',
    },
  },
  // The two required props, so a story that renders its own example needs no
  // args. Basic and CustomSize set both themselves.
  args: {
    data: ['development', 'staging', 'production'],
    selectedValue: 'staging',
  },
  decorators: [withThemeProvider],
} satisfies Meta<typeof RadioGroup>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * One choice out of three. The selected value lives in your state: pass it
 * back in `selectValue`.
 */
export const Usage: Story = {
  render: () => <DeliverySpeed />,
};

/** Change a control to see the group respond. Press an option to select it. */
export const Basic: Story = {
  render: (args) => {
    const [selectedValue, setSelectedValue] = useState(args.selectedValue);

    return (
      <RadioGroup
        data={args.data}
        labels={args.labels}
        title={args.title}
        labelPosition={args.labelPosition}
        type={args.type}
        size={args.size}
        disabled={args.disabled}
        selectedValue={selectedValue}
        selectValue={setSelectedValue}
      />
    );
  },
  args: {
    data: ['development', 'staging', 'production'],
    labels: ['Development', 'Staging', 'Production'],
    selectedValue: 'staging',
    title: 'Deployment target',
    labelPosition: 'right',
    type: 'primary',
    size: 'medium',
    disabled: false,
  },
};

/**
 * A number as `size` sets the diameter of the circles, and the labels scale
 * with it. Use it when the presets do not match the text around the group.
 */
export const CustomSize: Story = {
  render: (args) => {
    const [selectedValue, setSelectedValue] = useState(args.selectedValue);

    return (
      <RadioGroup
        data={args.data}
        labels={args.labels}
        title={args.title}
        labelPosition={args.labelPosition}
        type={args.type}
        size={args.size}
        disabled={args.disabled}
        selectedValue={selectedValue}
        selectValue={setSelectedValue}
      />
    );
  },
  args: {
    data: ['development', 'staging', 'production'],
    labels: ['Development', 'Staging', 'Production'],
    selectedValue: 'production',
    title: 'Large touch targets',
    labelPosition: 'right',
    type: 'primary',
    size: 28,
    disabled: false,
  },
  argTypes: {
    size: {
      control: {type: 'number', min: 12, max: 48, step: 2},
    },
  },
};
