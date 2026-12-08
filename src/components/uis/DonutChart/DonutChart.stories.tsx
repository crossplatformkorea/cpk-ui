import React from 'react';
import {View} from 'react-native';
import type {Meta, StoryObj} from '@storybook/react';

import {withThemeProvider} from '../../../../.storybook/decorators';
import {
  StoryCanvas,
  StoryHeader,
  StorySection,
} from '../../../../.storybook/story-ui';
import {Typography} from '../Typography/Typography';
import {DonutChart} from './DonutChart';
import StorageUse from './DonutChart.example';

const data = [
  {key: 'housing', label: 'Housing', value: 54, color: '#20C997'},
  {key: 'food', label: 'Food', value: 26, color: '#FF6B81'},
  {key: 'travel', label: 'Travel', value: 12, color: '#6EA8FE'},
  {key: 'other', label: 'Other', value: 8, color: '#F7C948'},
];

const meta = {
  title: 'Charts/DonutChart',
  component: DonutChart,
  decorators: [withThemeProvider],
  parameters: {
    docs: {
      description: {
        component:
          'A ring divided into colored segments that shows how a total splits into parts, with room in the center for the total itself. Use it for a handful of categories that add up to a whole, such as storage by file type; for a value that changes over time use LineChart, and for one share of a whole use ProgressBar. Each segment takes its share of the sum of the values, in the color the data gives it. The chart has a fixed `size` and draws no text: render the legend from the same data, and describe the values in `accessibilityLabel`.',
      },
      accessibility: [
        '- The chart is one image. Its name is `accessibilityLabel`, which is required.',
        '- The segments are not separate accessibility elements, and the chart never reads the `label` or `value` of a segment. The application has to put the numbers in `accessibilityLabel`, for example "Storage used, 100 GB: Photos 48 GB, Videos 27 GB".',
        '- On iOS and Android the `children` in the center belong to the same image and are not read on their own, so repeat a centered total in the label.',
        '- Segments differ by color alone. Show a legend with text beside the chart so the categories can be told apart without color.',
        '- The chart does not animate and has nothing to press or focus.',
      ].join('\n'),
    },
  },
} satisfies Meta<typeof DonutChart>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * Storage by file type, with the total in the center and a legend drawn
 * from the same data. The label carries the numbers for a screen reader.
 */
export const Usage: Story = {
  args: {accessibilityLabel: 'Storage used', data},
  render: () => (
    <View style={{maxWidth: 360}}>
      <StorageUse />
    </View>
  ),
};

/**
 * Four categories where one takes more than half. The gaps keep the small
 * segments apart, and the total sits in the center.
 */
export const CategoryShare: Story = {
  args: {
    accessibilityLabel:
      'Spending this month, $2,840: housing 54%, food 26%, travel 12%, other 8%',
    data,
  },
  render: (args) => (
    <StoryCanvas>
      <StoryHeader
        description="Segments stay legible when one category dominates. The centre total sits inside the chart image, so the label reads it too."
        title="Spending composition"
      />
      <StorySection label="Current month">
        <DonutChart {...args}>
          <Typography.Heading4>$2,840</Typography.Heading4>
        </DonutChart>
      </StorySection>
    </StoryCanvas>
  ),
};

/**
 * No data yet. `emptyColor` draws the full ring, so the chart keeps its
 * place and shape until the first value arrives. Without it the empty ring
 * takes `trackColor`, the color that shows in the gaps between segments.
 */
export const Empty: Story = {
  args: {
    accessibilityLabel: 'No category totals yet',
    data: [],
    emptyColor: '#DDE3EA',
  },
};
