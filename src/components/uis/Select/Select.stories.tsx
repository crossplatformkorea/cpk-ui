import React, {useState} from 'react';
import {View} from 'react-native';
import type {Meta, StoryObj} from '@storybook/react';

import {withThemeProvider} from '../../../../.storybook/decorators';
import {StoryCanvas, StorySection} from '../../../../.storybook/story-ui';

import {Select, type SelectProps} from './Select';
import CountryField from './Select.example';

const countries = [
  {value: 'kr', text: 'South Korea'},
  {value: 'jp', text: 'Japan'},
  {value: 'us', text: 'United States'},
  {value: 'de', text: 'Germany'},
  {value: 'aq', text: 'Antarctica', disabled: true},
];

const meta = {
  title: 'Inputs/Select',
  component: Select,
  decorators: [withThemeProvider],
  parameters: {
    docs: {
      description: {
        component:
          'A field that opens a list to choose one value from. Keep `selectedValue` in state and update it in `onValueChange`. The list opens in a bottom sheet, which suits touch screens and long lists; for two to five choices that should stay visible, use RadioGroup or SegmentedControl instead.',
      },
      accessibility: [
        '- The field has the `combobox` role. Its name is the `label`, or the `accessibilityLabel` when there is no label; give it one of the two.',
        '- The field reports the selected text, or the placeholder, as its value, and whether the list is open.',
        '- The list is a `radiogroup` and each option a `radio`: the chosen option is checked, and a disabled option is reported as disabled and cannot be chosen.',
        '- The field and every option are at least 44 points tall.',
      ].join('\n'),
    },
  },
  args: {
    label: 'Country',
    placeholder: 'Choose a country',
    values: countries,
    disabled: false,
  },
} satisfies Meta<typeof Select>;

export default meta;

type Story = StoryObj<typeof meta>;

function StatefulSelect(props: SelectProps) {
  const [value, setValue] = useState(props.selectedValue);

  return (
    <View style={{maxWidth: 360}}>
      <Select {...props} onValueChange={setValue} selectedValue={value} />
    </View>
  );
}

/** The selected value lives in your state: pass it back in `onValueChange`. */
export const Usage: Story = {
  render: () => (
    <View style={{maxWidth: 360}}>
      <CountryField />
    </View>
  ),
};

/** Change a control to see the field respond. */
export const Playground: Story = {
  render: (args) => <StatefulSelect {...args} />,
};

/**
 * The field as it is empty, filled, in error and disabled. A disabled option
 * stays in the list, dimmed, and cannot be chosen.
 */
export const States: Story = {
  render: () => (
    <StoryCanvas>
      <StorySection label="Empty, with a placeholder">
        <StatefulSelect
          label="Country"
          placeholder="Choose a country"
          values={countries}
        />
      </StorySection>
      <StorySection label="With a value">
        <StatefulSelect label="Country" selectedValue="jp" values={countries} />
      </StorySection>
      <StorySection label="Error">
        <StatefulSelect
          error="Choose a country to continue"
          label="Country"
          placeholder="Choose a country"
          values={countries}
        />
      </StorySection>
      <StorySection label="Disabled">
        <StatefulSelect
          disabled
          label="Country"
          selectedValue="kr"
          values={countries}
        />
      </StorySection>
    </StoryCanvas>
  ),
};
