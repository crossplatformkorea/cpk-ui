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
          'A row of tabs that switches between views of the same context. Tabs is the tab bar only: keep `selectedValue` in state and render the matching view below it. Use `scrollable` when the tabs may not fit. On the web the arrow keys, Home and End move between tabs.',
      },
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

export const Playground: Story = {
  render: ({selectedValue: _selectedValue, ...args}) => (
    <StatefulTabs {...args} />
  ),
};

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
