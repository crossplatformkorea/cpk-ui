import React from 'react';
import {View} from 'react-native';
import {action} from 'storybook/actions';
import type {Meta, StoryObj} from '@storybook/react';

import {withThemeProvider} from '../../../../.storybook/decorators';
import {
  StoryCanvas,
  StoryHeader,
  StorySection,
} from '../../../../.storybook/story-ui';
import {LineChart} from './LineChart';
import WeeklyVisits from './LineChart.example';

const data = [
  {key: 'may', label: 'May', value: 12000},
  {key: 'jun', label: 'Jun', value: 6500},
  {key: 'jul', label: 'Jul', value: 9200},
  {key: 'aug', label: 'Aug', value: 9000},
  {key: 'sep', label: 'Sep', value: 7200},
  {key: 'oct', label: 'Oct', value: 11400},
  {key: 'nov', label: 'Nov', value: 16800},
  {key: 'dec', label: 'Dec', value: 20500},
];

const meta = {
  title: 'Charts/LineChart',
  component: LineChart,
  decorators: [withThemeProvider],
  parameters: {
    docs: {
      description: {
        component:
          'One series of values joined by a line, with a label under each point. Use it to show how a number changes over a few steps in time, such as visits per day; to show how a total splits into parts use DonutChart. The chart fills the width of its parent and takes its colors from the theme. Pass `onSelect` to let the user press a point, and keep the pressed key in state as `selectedKey` to show its value in a box above the point. Without `onSelect` the chart is a single image. It draws one series and no numbers on the vertical axis, so the exact values come from the selection and from `formatValue`.',
      },
      accessibility: [
        '- Without `onSelect` the chart is one image. Its name is `accessibilityLabel`, or, when that is not given, every label with its formatted value, such as "Mon: 320 visits, Tue: 410 visits".',
        '- With `onSelect` each point is a button, named by the `accessibilityLabel` of its datum or, without one, by its label and formatted value. The outer view then has the `group` role and is not an accessibility element itself, so a screen reader moves through the buttons.',
        '- With `onSelect` the name of the chart is still read. On the web it is the name of the group. On iOS and Android the drawing is an image with that name, placed before the point buttons and beside them, not around them.',
        '- A value that is not finite is drawn at zero, and the tooltip and the screen reader read it as zero too.',
        '- The button of the selected point reports the selected state. On the web it reports `aria-pressed` instead.',
        '- On the web the point buttons are in the tab order from left to right, and Enter or Space selects the focused point.',
        '- The pressable area of a point is as tall as the chart and reaches halfway to the neighboring points, so it narrows as points are added. Seven points on a chart 320 points wide get 43 to 47 points each.',
        '- Labels that would overlap are left out of the drawing, except the label of the selected point. Every point keeps its name for a screen reader.',
        '- An empty chart is named by `emptyLabel`, which is English by default. Pass a translation, and pass `formatValue` so that values are read with their unit.',
        '- The selection shows as a larger filled point and a tooltip, not by color alone. The chart does not animate.',
      ].join('\n'),
    },
  },
} satisfies Meta<typeof LineChart>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * Visits for each day of a week. Pressing a point stores its key in state,
 * and the chart shows the value of that day.
 */
export const Usage: Story = {
  args: {data},
  render: () => (
    <View style={{maxWidth: 480}}>
      <WeeklyVisits />
    </View>
  ),
};

/**
 * Eight months with the last one selected and `formatValue` adding a
 * currency. Each point is a button, because `onSelect` is given.
 */
export const Trend: Story = {
  args: {
    data,
    formatValue: (value) => `₩${value.toLocaleString()}`,
    onSelect: action('onSelect'),
    selectedKey: 'dec',
  },
  render: (args) => (
    <StoryCanvas>
      <StoryHeader
        description="With onSelect, each point is a button whose touch area reaches halfway to its neighbours. Without it, the chart is one image labelled with the series."
        title="Monthly category trend"
      />
      <StorySection label="Twelve-month detail">
        <LineChart {...args} />
      </StorySection>
    </StoryCanvas>
  ),
};

/**
 * A month of days. Labels that would run into each other are left out at an
 * even interval, and the label of the selected point is always drawn.
 */
export const ManyPoints: Story = {
  args: {
    accessibilityLabel: 'Visits in October',
    data: Array.from({length: 31}, (_, index) => ({
      key: `day-${index + 1}`,
      label: `Oct ${index + 1}`,
      value: 240 + ((index * 37) % 11) * 28 + index * 6,
    })),
    onSelect: action('onSelect'),
    selectedKey: 'day-18',
  },
  render: (args) => (
    <StoryCanvas>
      <StoryHeader
        description="The labels thin out as the points get closer. A screen reader still reads every day."
        title="Daily visits"
      />
      <StorySection label="One month">
        <LineChart {...args} />
      </StorySection>
    </StoryCanvas>
  ),
};

/**
 * No data in the `compact` height. The chart keeps its frame and shows
 * `emptyLabel`, so the layout does not jump when the data arrives.
 */
export const Empty: Story = {
  args: {data: [], emptyLabel: 'No trend yet', variant: 'compact'},
  render: (args) => (
    <StoryCanvas>
      <StoryHeader
        description="The chart keeps its frame stable while data is unavailable."
        title="Empty trend"
      />
      <StorySection label="No observations">
        <LineChart {...args} />
      </StorySection>
    </StoryCanvas>
  ),
};
