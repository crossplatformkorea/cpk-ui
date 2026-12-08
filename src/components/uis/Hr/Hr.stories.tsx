import React from 'react';
import {View} from 'react-native';
import type {Meta, StoryObj} from '@storybook/react';

import {withThemeProvider} from '../../../../.storybook/decorators';
import {
  StoryCanvas,
  StorySection,
  StoryStack,
  StoryText,
} from '../../../../.storybook/story-ui';

import {Hr} from './Hr';
import AccountSections from './Hr.example';

const meta = {
  title: 'Display/Hr',
  component: Hr,
  decorators: [withThemeProvider],
  parameters: {
    docs: {
      description: {
        component:
          'A hairline across the full width of its parent, in the border color of the theme. Use it between sections that share one surface, such as the rows of a settings page. It is a `View` and takes every `View` prop; set its thickness or margin in `style`. To set content apart on a surface of its own, use Card.',
      },
      accessibility: [
        '- The line is a plain view half a point tall, with no role, no name and no focus. Assistive technology skips it.',
        '- It is decoration only. Give each section a heading or a label so the grouping does not depend on seeing the line.',
      ].join('\n'),
    },
  },
} satisfies Meta<typeof Hr>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * A line between the sections of a page. The parent sets the space around
 * it.
 */
export const Usage: Story = {
  render: () => (
    <View style={{maxWidth: 360}}>
      <AccountSections />
    </View>
  ),
};

/** The line on its own: half a point tall and as wide as its parent. */
export const Default: Story = {};

/**
 * The line between two blocks of text, and a heavier line made by setting a
 * `height` in `style`.
 */
export const InContent: Story = {
  render: () => (
    <StoryCanvas>
      <StorySection label="Section divider">
        <StoryStack>
          <StoryText>Account details</StoryText>
          <Hr />
          <StoryText>Notification preferences</StoryText>
        </StoryStack>
      </StorySection>
      <StorySection label="Custom weight">
        <Hr style={{height: 2}} />
      </StorySection>
    </StoryCanvas>
  ),
};
