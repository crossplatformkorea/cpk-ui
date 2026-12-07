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

const meta = {
  title: 'Inputs/Chip',
  component: Chip,
  decorators: [withThemeProvider],
  parameters: {
    docs: {
      description: {
        component:
          'A compact label for a filter, a choice or a tag. Pass `onPress` to make it a button, `selected` to make it a toggle, and `onClose` to add a remove button. Presses are accepted in a 44 point band, so chips stay comfortable to tap.',
      },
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
