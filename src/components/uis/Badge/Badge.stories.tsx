import React from 'react';
import type {Meta, StoryObj} from '@storybook/react';

import {withThemeProvider} from '../../../../.storybook/decorators';
import {
  StoryCanvas,
  StoryRow,
  StorySection,
} from '../../../../.storybook/story-ui';

import {Avatar} from '../Avatar/Avatar';
import {Icon} from '../Icon/Icon';
import {Badge} from './Badge';

const meta = {
  title: 'Display/Badge',
  component: Badge,
  decorators: [withThemeProvider],
  parameters: {
    docs: {
      description: {
        component:
          'A count or short status. Use it on its own in a row, or wrap an element to pin the badge to its top trailing corner. Without `text` it is a dot. Give `accessibilityLabel` the meaning ("3 unread messages"), not just the number.',
      },
    },
  },
  args: {
    text: 3,
    color: 'danger',
    type: 'solid',
    size: 'medium',
    max: 99,
  },
  argTypes: {
    color: {
      control: 'select',
      options: [
        'primary',
        'secondary',
        'success',
        'danger',
        'warning',
        'info',
        'light',
      ],
    },
    type: {control: 'inline-radio', options: ['solid', 'outlined']},
    size: {control: 'inline-radio', options: ['small', 'medium']},
  },
} satisfies Meta<typeof Badge>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Variants: Story = {
  render: () => (
    <StoryCanvas>
      <StorySection label="Colors">
        <StoryRow>
          <Badge color="primary" text="primary" />
          <Badge color="secondary" text="secondary" />
          <Badge color="success" text="success" />
          <Badge color="danger" text="danger" />
          <Badge color="warning" text="warning" />
          <Badge color="info" text="info" />
          <Badge color="light" text="light" />
        </StoryRow>
      </StorySection>
      <StorySection label="Outlined">
        <StoryRow>
          <Badge color="primary" text="Draft" type="outlined" />
          <Badge color="success" text="Paid" type="outlined" />
          <Badge color="danger" text="Overdue" type="outlined" />
        </StoryRow>
      </StorySection>
      <StorySection label="Counts, sizes and the dot">
        <StoryRow>
          <Badge text={3} />
          <Badge text={42} />
          <Badge text={250} />
          <Badge size="small" text={3} />
          <Badge size="small" text={250} />
          <Badge accessibilityLabel="Unread" />
          <Badge accessibilityLabel="Online" color="success" size="small" />
        </StoryRow>
      </StorySection>
    </StoryCanvas>
  ),
};

export const Pinned: Story = {
  render: () => (
    <StoryCanvas>
      <StorySection label="Pinned to an icon or an avatar">
        <StoryRow style={{gap: 28}}>
          <Badge accessibilityLabel="3 unread notifications" text={3}>
            <Icon name="Bell" size={28} />
          </Badge>
          <Badge accessibilityLabel="More than 99 unread messages" text={120}>
            <Icon name="Envelope" size={28} />
          </Badge>
          <Badge accessibilityLabel="Online" color="success">
            <Avatar name="Ada Lovelace" />
          </Badge>
          <Badge text={0}>
            <Icon name="Bell" size={28} />
          </Badge>
        </StoryRow>
      </StorySection>
    </StoryCanvas>
  ),
};
