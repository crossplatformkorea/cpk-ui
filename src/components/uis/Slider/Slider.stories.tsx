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
import VolumeSetting from './Slider.example';

const meta = {
  title: 'Inputs/Slider',
  component: Slider,
  decorators: [withThemeProvider],
  parameters: {
    docs: {
      description: {
        component:
          'Picks a number from a range. Keep `value` in state and update it in `onValueChange`; use `onSlidingComplete` for work that should happen once, such as saving. Give `accessibilityLabel` what the slider controls and `formatValue` how the value should be read. On the web the arrow keys, Page Up, Page Down, Home and End change the value. A slider suits a value the user adjusts by feel, such as volume. For a few named levels use SegmentedControl, and for an exact number let the user type it in EditText.',
      },
      accessibility: [
        '- The slider has the `adjustable` role, which is `slider` on the web. Its name comes only from `accessibilityLabel`, so always pass what the slider controls.',
        '- On iOS and Android it reports its position as a percentage from 0 to 100, and reads the value as the text `formatValue` returns, or the number itself. On the web it reports the real minimum, maximum and current value, with the same text.',
        '- It answers the increment and decrement actions of a screen reader. One action moves the value by one `step`, or by a tenth of the range when there is no step.',
        '- On the web it is a tab stop. The arrow keys move the value by one step, with Left and Right swapped in a right-to-left layout; Page Up and Page Down move it five steps; Home and End go to the minimum and the maximum.',
        '- A change from a key or an assistive action calls `onValueChange` and then `onSlidingComplete`.',
        '- A disabled slider reports that it is disabled, leaves the tab order on the web and ignores drags, keys and actions.',
        '- The touch target is 44 points tall and as wide as the slider. The thumb is 24 points across.',
        '- Nothing is animated: the thumb follows the value directly.',
      ].join('\n'),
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

/**
 * A volume setting. The value lives in your state, the text above reads it,
 * and `formatValue` tells a screen reader to say "40 percent".
 */
export const Usage: Story = {
  render: () => (
    <View style={{maxWidth: 360}}>
      <VolumeSetting />
    </View>
  ),
};

/**
 * Change a control to see the slider respond. The text below shows the live
 * value and the value at the last release.
 */
export const Playground: Story = {
  render: (args) => <StatefulSlider {...args} />,
};

/**
 * Whole numbers with a formatted value, coarse steps, a continuous range
 * without a step, and a disabled slider.
 */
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
