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
import ArticlePreview from './Skeleton.example';

const meta = {
  title: 'Feedback/Skeleton',
  component: Skeleton,
  decorators: [withThemeProvider],
  parameters: {
    docs: {
      description: {
        component:
          'A placeholder in the shape of content that is still loading. Compose several to mirror the layout that will appear, so the screen does not jump when the content arrives. Skeletons are hidden from assistive technology: give the region that is loading `role="status"`, a label and a busy state instead. The pulse stops when the system asks to reduce motion. Choose it when you know the layout that is coming, such as a list, a card or an article. Choose LoadingIndicator for a short wait with nothing to preview, and ProgressBar when the work can report how far along it is.',
      },
      accessibility: [
        '- A skeleton is hidden from assistive technology on every platform (`aria-hidden`, `accessibilityElementsHidden`, `importantForAccessibility="no-hide-descendants"`). It has no role and no name.',
        '- The loading state is yours to report. Give the view around the skeletons `role="status"`, an `accessibilityLabel` such as "Loading article", and a busy state (`accessibilityState={{busy: true}}`, `aria-busy`), as the usage example does.',
        '- The pulse stops when the system asks for reduced motion, and with `animated={false}`. The placeholder then stays at full opacity.',
      ].join('\n'),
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

/**
 * Show skeletons in the layout of the content while it loads, then swap in
 * the content. The view around them reports the loading state.
 */
export const Usage: Story = {
  render: () => (
    <View style={{maxWidth: 360}}>
      <ArticlePreview />
    </View>
  ),
};

/** One placeholder. Change a control to see it respond. */
export const Playground: Story = {};

/**
 * The three shapes and a placeholder that does not pulse. Use `rounded` for
 * text and cards, `rectangle` for images and `circle` for avatars.
 */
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

/**
 * Rows of an avatar and two lines of text, as a loading list would show
 * them. The view around the rows has `role="status"`, a label and a busy
 * state, because the skeletons themselves are hidden from screen readers.
 */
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
