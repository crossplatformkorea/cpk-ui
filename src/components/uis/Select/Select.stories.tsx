import React, {useState} from 'react';
import {View} from 'react-native';
import type {Meta, StoryObj} from '@storybook/react';

import {withThemeProvider} from '../../../../.storybook/decorators';
import {StoryCanvas, StorySection} from '../../../../.storybook/story-ui';

import {Select, type SelectProps} from './Select';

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

export const Playground: Story = {
  render: (args) => <StatefulSelect {...args} />,
};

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
