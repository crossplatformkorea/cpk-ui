import React, {useState} from 'react';
import {View} from 'react-native';
import type {Meta, StoryObj} from '@storybook/react';

import {withThemeProvider} from '../../../../.storybook/decorators';
import {
  StoryCanvas,
  StorySection,
  StoryText,
} from '../../../../.storybook/story-ui';

import {Icon} from '../Icon/Icon';
import {Tabs, type TabsProps} from './Tabs';
import ArticleSections from './Tabs.example';

const sections = [
  {value: 'overview', text: 'Overview'},
  {value: 'activity', text: 'Activity'},
  {value: 'members', text: 'Members'},
];

const meta = {
  title: 'Display/Tabs',
  component: Tabs,
  decorators: [withThemeProvider],
  parameters: {
    docs: {
      description: {
        component:
          'A row of tabs that switches between views of the same context. Tabs is the tab bar only: keep `selectedValue` in state and render the matching view below it. Use `scrollable` when the tabs may not fit. On the web the arrow keys, Home and End move between tabs. To choose between a few values of one setting without changing the view, use SegmentedControl instead.',
      },
      accessibility: [
        '- The bar has the `tablist` role and is named by `accessibilityLabel`; give it one.',
        '- Each tab has the `tab` role and is named by its `text`, so an icon in `startElement` is not announced. A tab reports whether it is selected and whether it is disabled.',
        '- On the web only the selected tab is in the tab order, or the first enabled one when the selected tab is disabled or missing; Space selects it. The Left and Right arrow keys move to the previous and the next enabled tab and wrap around, and Home and End go to the first and the last. The tab the keys reach is selected and focused at once. The arrows swap in a right-to-left layout.',
        '- A tab is at least 44 points tall.',
        '- A scrollable bar scrolls to keep the selected tab in view.',
        '- The indicator slides to the selected tab in 200 ms. With reduced motion on it moves without a transition, and a scrollable bar jumps to the tab.',
        '- Tabs renders no panel and sets no `aria-controls`. Render the view for `selectedValue` below the bar yourself.',
      ].join('\n'),
    },
  },
  args: {
    values: sections,
    selectedValue: 'overview',
    layout: 'fixed',
    color: 'primary',
    accessibilityLabel: 'Project sections',
  },
  argTypes: {
    layout: {control: 'inline-radio', options: ['fixed', 'scrollable']},
    color: {
      control: 'select',
      options: ['primary', 'secondary', 'success', 'danger', 'warning', 'info'],
    },
  },
} satisfies Meta<typeof Tabs>;

export default meta;

type Story = StoryObj<typeof meta>;

function StatefulTabs(props: Omit<TabsProps, 'selectedValue'>) {
  const [selected, setSelected] = useState(props.values[0].value);

  return (
    <View style={{gap: 16, maxWidth: 420}}>
      <Tabs {...props} onValueChange={setSelected} selectedValue={selected} />
      <StoryText>
        {props.values.find((item) => item.value === selected)?.text} view
      </StoryText>
    </View>
  );
}

/**
 * The selected tab lives in your state. Tabs draws the bar only, so the
 * screen renders the view for the selected value below it.
 */
export const Usage: Story = {
  render: () => (
    <View style={{maxWidth: 420}}>
      <ArticleSections />
    </View>
  ),
};

/** Change a control to see the bar respond. */
export const Playground: Story = {
  render: ({selectedValue: _selectedValue, ...args}) => (
    <StatefulTabs {...args} />
  ),
};

/**
 * Fixed tabs share the width, for a few short labels. Scrollable tabs take the
 * width of their text and scroll sideways, for many. The last bar has icons,
 * a disabled tab and a color.
 */
export const Layouts: Story = {
  render: () => (
    <StoryCanvas>
      <StorySection label="Fixed: equal widths">
        <StatefulTabs accessibilityLabel="Project sections" values={sections} />
      </StorySection>
      <StorySection label="Scrollable: sized to the text">
        <StatefulTabs
          accessibilityLabel="Categories"
          layout="scrollable"
          values={[
            'All',
            'Design',
            'Engineering',
            'Research',
            'Marketing',
            'Operations',
            'Finance',
            'Support',
          ].map((text) => ({value: text, text}))}
        />
      </StorySection>
      <StorySection label="Icons, a disabled tab and a color">
        <StatefulTabs
          accessibilityLabel="Inbox"
          color="secondary"
          values={[
            {
              value: 'inbox',
              text: 'Inbox',
              startElement: <Icon name="Tray" size={16} />,
            },
            {
              value: 'sent',
              text: 'Sent',
              startElement: <Icon name="PaperPlaneTilt" size={16} />,
            },
            {value: 'archive', text: 'Archive', disabled: true},
          ]}
        />
      </StorySection>
    </StoryCanvas>
  ),
};
