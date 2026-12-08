import React, {useState} from 'react';
import type {Meta, StoryObj} from '@storybook/react';

import {withThemeProvider} from '../../../../.storybook/decorators';
import {
  StoryCanvas,
  StoryRow,
  StorySection,
} from '../../../../.storybook/story-ui';

import {Avatar} from '../Avatar/Avatar';
import {Icon} from '../Icon/Icon';
import {Chip} from './Chip';
import CategoryFilter from './Chip.example';

const meta = {
  title: 'Inputs/Chip',
  component: Chip,
  decorators: [withThemeProvider],
  parameters: {
    docs: {
      description: {
        component:
          'A compact label for a filter, a choice or a tag. Pass `onPress` to make it a button, a boolean `selected` to make it a toggle, and `onClose` to add a remove button; with none of them it is plain text. Chips suit a set of options that wraps onto several lines. For one choice among a few that stay side by side, use SegmentedControl; for an action, use Button.',
      },
      accessibility: [
        '- With `onPress` the chip is a `button`. Its name is the `accessibilityLabel`, or the `text`.',
        '- With a boolean `selected` the button reports whether it is selected, and whether it is pressed on the web. Leave `selected` undefined for a chip that only does something.',
        '- Without `onPress` the chip is text: on iOS and Android one element with the `text` role, on the web its visible text. An `accessibilityLabel` on the web turns it into a named `group`.',
        '- The remove button is a second `button`, named by `closeAccessibilityLabel`. The default is the English word "Remove" and the chip text, so pass a translated label in other languages.',
        '- A disabled chip reports both buttons as disabled, and neither responds.',
        '- Both buttons accept presses in a band 44 points tall around the chip, which is 32 or 24 points tall. On iOS and Android the remove button also takes presses 4 points before it and 8 points after it, on the side the layout direction puts it.',
        '- That band reaches into the space around the chip, also where a parent view wraps it tightly. A parent that clips its overflow cuts that part off.',
        '- On the web the chip and its remove button are separate tab stops, and Enter or Space presses them.',
      ].join('\n'),
    },
  },
  args: {
    text: 'Design',
    selected: false,
    disabled: false,
    color: 'primary',
    size: 'medium',
  },
  argTypes: {
    color: {
      control: 'select',
      options: ['primary', 'secondary', 'success', 'danger', 'warning', 'info'],
    },
    size: {control: 'inline-radio', options: ['small', 'medium']},
  },
} satisfies Meta<typeof Chip>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * A filter where several categories can be on at once. Each chip is a toggle:
 * `selected` comes from your state and `onPress` flips it.
 */
export const Usage: Story = {
  render: () => <CategoryFilter />,
};

/** Change a control to see the chip respond. */
export const Playground: Story = {
  args: {onPress: () => {}},
};

function FilterChips() {
  const filters = ['All', 'Design', 'Engineering', 'Research'];
  const [selected, setSelected] = useState('Design');

  return (
    <StoryRow>
      {filters.map((filter) => (
        <Chip
          key={filter}
          onPress={() => setSelected(filter)}
          selected={selected === filter}
          text={filter}
        />
      ))}
    </StoryRow>
  );
}

function RemovableChips() {
  const [tags, setTags] = useState(['react-native', 'expo', 'typescript']);

  return (
    <StoryRow>
      {tags.map((tag) => (
        <Chip
          key={tag}
          onClose={() => setTags(tags.filter((item) => item !== tag))}
          text={tag}
        />
      ))}
    </StoryRow>
  );
}

/**
 * Chips as a filter with one selected at a time, as removable tags, in every
 * color when selected, and with a start element, at the small size and
 * disabled.
 */
export const States: Story = {
  render: () => (
    <StoryCanvas>
      <StorySection label="Filter: one selected at a time">
        <FilterChips />
      </StorySection>
      <StorySection label="Removable tags">
        <RemovableChips />
      </StorySection>
      <StorySection label="Colors when selected">
        <StoryRow>
          <Chip color="primary" onPress={() => {}} selected text="primary" />
          <Chip
            color="secondary"
            onPress={() => {}}
            selected
            text="secondary"
          />
          <Chip color="success" onPress={() => {}} selected text="success" />
          <Chip color="danger" onPress={() => {}} selected text="danger" />
          <Chip color="warning" onPress={() => {}} selected text="warning" />
          <Chip color="info" onPress={() => {}} selected text="info" />
        </StoryRow>
      </StorySection>
      <StorySection label="Start element, sizes and disabled">
        <StoryRow>
          <Chip
            onPress={() => {}}
            startElement={<Icon name="MapPin" size={14} />}
            text="Seoul"
          />
          <Chip
            onClose={() => {}}
            startElement={<Avatar name="Ada Lovelace" size={20} />}
            text="Ada Lovelace"
          />
          <Chip onPress={() => {}} size="small" text="small" />
          <Chip onClose={() => {}} size="small" text="small" />
          <Chip disabled onPress={() => {}} text="disabled" />
          <Chip disabled onClose={() => {}} selected text="disabled" />
        </StoryRow>
      </StorySection>
    </StoryCanvas>
  ),
};
