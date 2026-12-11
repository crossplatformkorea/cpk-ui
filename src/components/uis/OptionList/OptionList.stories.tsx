import React, {useState} from 'react';
import {View} from 'react-native';
import type {Meta, StoryObj} from '@storybook/react';

import {withThemeProvider} from '../../../../.storybook/decorators';
import {StoryCanvas, StorySection} from '../../../../.storybook/story-ui';

import {OptionList, type OptionListProps} from './OptionList';
import CurrencyList from './OptionList.example';

const currencies = [
  {value: 'krw', text: 'Korean won'},
  {value: 'jpy', text: 'Japanese yen'},
  {value: 'usd', text: 'US dollar'},
  {value: 'eur', text: 'Euro'},
  {value: 'gbp', text: 'Pound sterling'},
  {value: 'xau', text: 'Gold', disabled: true},
];

const meta = {
  title: 'Inputs/OptionList',
  component: OptionList,
  decorators: [withThemeProvider],
  parameters: {
    docs: {
      description: {
        component:
          'A list of options to choose one from, shown in place: the body of a settings screen or of a sheet of your own. Keep `selectedValue` in state and update it in `onValueChange`. `searchable` adds a field that filters a long list. The list scrolls inside itself, so give it a height or `flex: 1`. Inside the scroll view of a screen pass `scrollEnabled={false}`: the list is then as tall as its rows. For a field that opens such a list use Select, which is built on the same rows; for two to five choices in a form use RadioGroup.',
      },
      accessibility: [
        '- The list is a `radiogroup`, named by `accessibilityLabel`, and each row a `radio` named by its text. The chosen row is checked, and a disabled row is reported as disabled and cannot be chosen.',
        '- On the web every enabled row is a tab stop, and Enter or Space chooses it.',
        '- The search field is named by `searchPlaceholder`. When nothing matches, `emptyText` takes the place of the list.',
        '- Every row is at least 48 points tall.',
        '- The default texts are English. Pass `searchPlaceholder` and `emptyText` in the language of the application.',
      ].join('\n'),
    },
  },
  args: {
    values: currencies,
    selectedValue: 'krw',
    searchable: false,
    indicator: 'check',
    divided: false,
    scrollEnabled: true,
  },
  argTypes: {
    indicator: {control: 'radio', options: ['check', 'radio']},
  },
} satisfies Meta<typeof OptionList>;

export default meta;

type Story = StoryObj<typeof meta>;

function StatefulList(props: OptionListProps) {
  const [value, setValue] = useState(props.selectedValue);

  return (
    <View style={{height: 300, maxWidth: 420}}>
      <OptionList
        {...props}
        onValueChange={setValue}
        selectedValue={value}
        style={{flex: 1}}
      />
    </View>
  );
}

/**
 * A searchable list of currencies. The selected value lives in your state:
 * pass it back in `onValueChange`.
 */
export const Usage: Story = {
  render: () => (
    <View style={{maxWidth: 420}}>
      <CurrencyList />
    </View>
  ),
};

/** Change a control to see the list respond. */
export const Playground: Story = {
  render: (args) => <StatefulList {...args} />,
};

function InlineList(props: OptionListProps) {
  const [value, setValue] = useState(props.selectedValue);

  return (
    <View style={{maxWidth: 420}}>
      <OptionList
        {...props}
        onValueChange={setValue}
        scrollEnabled={false}
        selectedValue={value}
      />
    </View>
  );
}

/**
 * `indicator="check"` marks the chosen row only. `indicator="radio"` shows a
 * circle on every row, which says before any press that one row is chosen at
 * a time. `divided` draws a hairline under each row. This page scrolls, so
 * the lists have `scrollEnabled={false}` and are as tall as their rows.
 */
export const Indicators: Story = {
  render: () => (
    <StoryCanvas>
      <StorySection label="Check, the default">
        <InlineList selectedValue="jpy" values={currencies} />
      </StorySection>
      <StorySection label="Radio, divided">
        <InlineList
          divided
          indicator="radio"
          selectedValue="jpy"
          values={currencies}
        />
      </StorySection>
    </StoryCanvas>
  ),
};

/**
 * `searchable` filters by the text and the value of each option, whatever
 * the case. Type "peso" to see the text for no match.
 */
export const Search: Story = {
  render: () => (
    <StoryCanvas>
      <StorySection label="Type to filter">
        <InlineList
          emptyText="No currency by that name"
          searchPlaceholder="Search currencies"
          searchable
          selectedValue="usd"
          values={currencies}
        />
      </StorySection>
    </StoryCanvas>
  ),
};
