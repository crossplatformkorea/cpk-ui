import React from 'react';
import {View} from 'react-native';
import type {Meta, StoryObj} from '@storybook/react';

import {withThemeProvider} from '../../../../.storybook/decorators';
import {
  StoryCanvas,
  StoryRow,
  StorySection,
  StoryStack,
} from '../../../../.storybook/story-ui';

import {Skeleton} from './Skeleton';

const meta = {
  title: 'Feedback/Skeleton',
  component: Skeleton,
  decorators: [withThemeProvider],
  parameters: {
    docs: {
      description: {
        component:
          'A placeholder in the shape of content that is still loading. Compose several to mirror the layout that will appear. Skeletons are hidden from assistive technology: give the region that is loading `role="status"`, a label and a busy state instead. The pulse stops when the system asks to reduce motion.',
      },
    },
  },
  args: {
    width: 240,
    height: 16,
    shape: 'rounded',
    animated: true,
  },
  argTypes: {
    shape: {
      control: 'inline-radio',
      options: ['rounded', 'rectangle', 'circle'],
    },
  },
} satisfies Meta<typeof Skeleton>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Shapes: Story = {
  render: () => (
    <StoryCanvas>
      <StorySection label="Rounded, rectangle, circle">
        <StoryRow>
          <Skeleton height={48} width={120} />
          <Skeleton height={48} shape="rectangle" width={120} />
          <Skeleton height={48} shape="circle" width={48} />
        </StoryRow>
      </StorySection>
      <StorySection label="Not animated">
        <Skeleton animated={false} width={240} />
      </StorySection>
    </StoryCanvas>
  ),
};

export const ListItem: Story = {
  render: () => (
    <StoryCanvas>
      <StorySection label="A loading list mirrors the rows that will appear">
        <View
          accessibilityLabel="Loading people"
          accessibilityState={{busy: true}}
          accessible
          aria-busy
          role="status"
          style={{gap: 16, maxWidth: 360}}
        >
          {[0, 1, 2].map((row) => (
            <StoryRow key={row}>
              <Skeleton height={40} shape="circle" width={40} />
              <StoryStack style={{flex: 1, gap: 8}}>
                <Skeleton width="60%" />
                <Skeleton height={12} width="90%" />
              </StoryStack>
            </StoryRow>
          ))}
        </View>
      </StorySection>
    </StoryCanvas>
  ),
};
