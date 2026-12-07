import React from 'react';
import {View} from 'react-native';
import type {Meta, StoryObj} from '@storybook/react';

import {withThemeProvider} from '../../../../.storybook/decorators';
import {
  StoryCanvas,
  StoryRow,
  StorySection,
} from '../../../../.storybook/story-ui';

import {Button} from '../Button/Button';
import {IconButton} from '../IconButton/IconButton';
import {Tooltip} from './Tooltip';

const meta = {
  title: 'Feedback/Tooltip',
  component: Tooltip,
  decorators: [withThemeProvider],
  parameters: {
    docs: {
      description: {
        component:
          'A short label for an element whose meaning is not spelled out, such as an icon button. It appears when the pointer rests on the element or the keyboard focuses it, and on a long press on touch screens; Escape hides it. Give the element itself an `accessibilityLabel`: the tooltip is extra help, not its name. It is drawn next to the element, so a parent that clips its children can cut it off.',
      },
    },
  },
  args: {
    text: 'Copy link',
    placement: 'top',
    children: null,
  },
  argTypes: {
    placement: {control: 'inline-radio', options: ['top', 'bottom']},
  },
} satisfies Meta<typeof Tooltip>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => (
    <View style={{padding: 48}}>
      <Tooltip {...args}>
        <IconButton
          accessibilityLabel="Copy link"
          icon="Link"
          onPress={() => {}}
        />
      </Tooltip>
    </View>
  ),
};

export const Placements: Story = {
  render: () => (
    <StoryCanvas>
      <StorySection label="Hover, focus or long-press each button">
        {/* Room on every side: the story canvas clips what leaves it. */}
        <StoryRow style={{gap: 32, paddingHorizontal: 56, paddingVertical: 40}}>
          <Tooltip text="Above the element">
            <Button onPress={() => {}} text="top" />
          </Tooltip>
          <Tooltip placement="bottom" text="Below the element">
            <Button onPress={() => {}} text="bottom" />
          </Tooltip>
          <Tooltip text="A longer explanation wraps onto a second line when it has to">
            <IconButton
              accessibilityLabel="More information"
              icon="Info"
              onPress={() => {}}
            />
          </Tooltip>
        </StoryRow>
      </StorySection>
    </StoryCanvas>
  ),
};
