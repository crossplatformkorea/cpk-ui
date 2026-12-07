import React, {useState} from 'react';
import {View} from 'react-native';
import type {Meta, StoryObj} from '@storybook/react';

import {withThemeProvider} from '../../../../.storybook/decorators';
import {
  StoryCanvas,
  StorySection,
  StoryText,
} from '../../../../.storybook/story-ui';

import {Slider, type SliderProps} from './Slider';

const meta = {
  title: 'Inputs/Slider',
  component: Slider,
  decorators: [withThemeProvider],
  parameters: {
    docs: {
      description: {
        component:
          'Picks a number from a range. Keep `value` in state and update it in `onValueChange`; use `onSlidingComplete` for work that should happen once, such as saving. Give `accessibilityLabel` what the slider controls and `formatValue` how the value should be read. On the web the arrow keys, Page Up, Page Down, Home and End change the value.',
      },
    },
  },
  args: {
    value: 40,
    minimumValue: 0,
    maximumValue: 100,
    step: 1,
    disabled: false,
    color: 'primary',
    accessibilityLabel: 'Volume',
  },
  argTypes: {
    color: {
      control: 'select',
      options: ['primary', 'secondary', 'success', 'danger', 'warning', 'info'],
    },
  },
} satisfies Meta<typeof Slider>;

export default meta;

type Story = StoryObj<typeof meta>;

function StatefulSlider(props: SliderProps) {
  const [value, setValue] = useState(props.value);
  const [saved, setSaved] = useState(props.value);

  return (
    <View style={{gap: 4, maxWidth: 360}}>
      <Slider
        {...props}
        onSlidingComplete={setSaved}
        onValueChange={setValue}
        value={value}
      />
      <StoryText>
        {props.formatValue?.(value) ?? value} (released at {saved})
      </StoryText>
    </View>
  );
}

export const Playground: Story = {
  render: (args) => <StatefulSlider {...args} />,
};

export const Variants: Story = {
  render: () => (
    <StoryCanvas>
      <StorySection label="Whole numbers">
        <StatefulSlider
          accessibilityLabel="Volume"
          formatValue={(value) => `${value}%`}
          maximumValue={100}
          step={1}
          value={40}
        />
      </StorySection>
      <StorySection label="Coarse steps">
        <StatefulSlider
          accessibilityLabel="Text size"
          color="secondary"
          maximumValue={24}
          minimumValue={12}
          step={4}
          value={16}
        />
      </StorySection>
      <StorySection label="Continuous">
        <StatefulSlider
          accessibilityLabel="Opacity"
          color="success"
          formatValue={(value) => value.toFixed(2)}
          value={0.5}
        />
      </StorySection>
      <StorySection label="Disabled">
        <View style={{maxWidth: 360}}>
          <Slider accessibilityLabel="Brightness" disabled value={0.3} />
        </View>
      </StorySection>
    </StoryCanvas>
  ),
};
