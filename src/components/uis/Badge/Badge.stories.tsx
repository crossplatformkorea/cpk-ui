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
import InboxStatus from './Badge.example';

const meta = {
  title: 'Display/Badge',
  component: Badge,
  decorators: [withThemeProvider],
  parameters: {
    docs: {
      description: {
        component:
          'A count or a short status in a small pill. Use it on its own in a row, or wrap an element to pin the badge to its top trailing corner. Without `text` it is a dot, a count of zero hides it, and a number above `max` reads as `99+`. Give `accessibilityLabel` the meaning ("3 unread messages"), not just the number. A badge only informs: for a label the user can press, use Chip.',
      },
      accessibility: [
        '- A badge with text is one element whose name is the `accessibilityLabel`, or the text it shows when there is none, so a count above `max` is read as "99+". Its role is `text` on iOS and Android and `image` on the web.',
        '- A dot has no text. With an `accessibilityLabel` it is announced by that label; without one it is hidden from assistive technology, so a dot that carries meaning needs a label.',
        '- A count of zero renders nothing unless `showZero` is set, so nothing is announced.',
        '- A pinned badge comes after its `children` in reading order and is announced on its own. It does not change the name of the element it is pinned to.',
        '- The badge takes no focus and no presses, and it has no animation.',
      ].join('\n'),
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

/**
 * A count pinned to an icon. The count lives in your state: the badge hides
 * itself at zero, and its label says what the number counts.
 */
export const Usage: Story = {
  render: () => <InboxStatus />,
};

/** Change a control to see the badge respond. */
export const Playground: Story = {};

/**
 * The seven colors, the outlined type for a quieter status, and counts at
 * both sizes down to the dot.
 */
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

/**
 * Badges pinned to an icon and to an avatar: a count, a count above `max`, a
 * status dot, and a zero that stays hidden.
 */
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
