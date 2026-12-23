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
        '- On the web the field is a tab stop, and Enter, Space, Up or Down opens the list. With `error` it is reported as invalid there.',
        '- The field reports the selected text, or the placeholder, as its value, and whether the list is open.',
        '- The `error` text is announced when it appears.',
        '- The list is a `radiogroup` and each option a `radio`: the chosen option is checked, and a disabled option is reported as disabled and cannot be chosen.',
        '- With `searchable`, the search field is named by `searchPlaceholder`, and `emptyText` takes the place of the list when nothing matches. Both default to English.',
        '- With `confirmText`, pressing an option checks it and leaves the list open; the button reports it. Closing the list any other way keeps the value there was.',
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

const currencies = [
  {value: 'krw', text: 'Korean won'},
  {value: 'jpy', text: 'Japanese yen'},
  {value: 'usd', text: 'US dollar'},
  {value: 'eur', text: 'Euro'},
  {value: 'gbp', text: 'Pound sterling'},
  {value: 'cny', text: 'Chinese yuan'},
  {value: 'aud', text: 'Australian dollar'},
  {value: 'cad', text: 'Canadian dollar'},
  {value: 'chf', text: 'Swiss franc'},
  {value: 'idr', text: 'Indonesian rupiah'},
  {value: 'vnd', text: 'Vietnamese dong'},
];

/**
 * `searchable` puts a search field above a long list. `confirmText` adds a
 * button: an option is then only marked when pressed, and the button reports
 * it, so a slip of the finger changes nothing.
 */
export const SearchAndConfirm: Story = {
  render: () => (
    <StoryCanvas>
      <StorySection label="Searchable">
        <StatefulSelect
          emptyText="No currency by that name"
          label="Currency"
          placeholder="Choose a currency"
          searchPlaceholder="Search currencies"
          searchable
          values={currencies}
        />
      </StorySection>
      <StorySection label="Searchable, with a confirm button">
        <StatefulSelect
          confirmText="Apply"
          label="Currency"
          searchPlaceholder="Search currencies"
          searchable
          selectedValue="krw"
          values={currencies}
        />
      </StorySection>
    </StoryCanvas>
  ),
};
