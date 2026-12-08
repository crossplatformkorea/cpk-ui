import React, {useEffect, useState, type ComponentProps} from 'react';
import {View} from 'react-native';
import type {Meta, StoryObj} from '@storybook/react';
import {SwitchToggle} from './SwitchToggle';
import NotificationSetting from './SwitchToggle.example';
import {withThemeProvider} from '../../../../.storybook/decorators';
import {
  StoryCanvas,
  StoryRow,
  StorySection,
  StoryStack,
  StoryText,
} from '../../../../.storybook/story-ui';

function InteractiveSwitch(props: ComponentProps<typeof SwitchToggle>) {
  const [isOn, setIsOn] = useState(props.isOn);

  useEffect(() => setIsOn(props.isOn), [props.isOn]);

  return (
    <StoryStack style={{alignItems: 'center'}}>
      <SwitchToggle
        {...props}
        isOn={isOn}
        onPress={() => {
          setIsOn((value) => !value);
          props.onPress?.();
        }}
      />
      <StoryText>{isOn ? 'Enabled' : 'Disabled'}</StoryText>
    </StoryStack>
  );
}

function TogglePreview({
  initialValue = false,
  size,
}: {
  initialValue?: boolean;
  size: 'small' | 'medium' | 'large' | number;
}) {
  const [isOn, setIsOn] = useState(initialValue);

  return (
    <StoryStack style={{alignItems: 'center'}}>
      <SwitchToggle
        accessibilityLabel={`Toggle ${String(size)}`}
        isOn={isOn}
        onPress={() => setIsOn((value) => !value)}
        size={size}
      />
      <StoryText>{isOn ? 'On' : 'Off'}</StoryText>
    </StoryStack>
  );
}

const meta = {
  title: 'Inputs/SwitchToggle',
  component: SwitchToggle,
  parameters: {
    docs: {
      description: {
        component:
          'An on and off switch for a setting that takes effect the moment it changes. Keep `isOn` in state and flip it in `onPress`. The switch has no text of its own: put a label beside it and pass the same words as `accessibilityLabel`. Use Checkbox instead when the choice is saved with the rest of a form, or when several options are chosen together.',
      },
      accessibility: [
        '- The pressable has the `switch` role and reports whether it is on and whether it is disabled.',
        '- Its name comes only from `accessibilityLabel`. The component draws no text, so a switch without one has no name; pass the words of the label beside it.',
        '- With `disabled` the switch takes no press, the track is dimmed, and on the web it is not a tab stop.',
        '- The track is 56 by 30 points at `medium`, 40 by 24 at `small` and 80 by 40 at `large`. A side under 44 points takes presses on a 44 point area around the track. That area reaches into the space around the switch, also where a parent view wraps it tightly. A parent that clips its overflow cuts that part off.',
        '- On the web the switch is a tab stop, and the Enter key or the Space key presses it.',
        '- The thumb slides and the colors change over `duration`, 300 milliseconds by default. When the system asks for reduced motion they change at once.',
      ].join('\n'),
    },
  },
  args: {
    accessibilityLabel: 'Notifications',
    isOn: false,
    size: 'medium',
  },
  argTypes: {
    size: {
      control: 'radio',
      options: ['small', 'medium', 'large', 24, 30, 36, 42],
    },
  },
  decorators: [withThemeProvider],
} satisfies Meta<typeof SwitchToggle>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * A settings row. The label is separate text, the switch repeats it as its
 * accessible name, and pressing flips the value in your state.
 */
export const Usage: Story = {
  render: () => (
    <View style={{maxWidth: 360}}>
      <NotificationSetting />
    </View>
  ),
};

/** Change a control to see the switch respond. Press it to toggle it. */
export const Basic: Story = {
  args: {},
  render: (args) => <InteractiveSwitch {...args} />,
};

/**
 * The three preset sizes and a numeric one, some on and some off. Press each
 * to see the thumb slide and the track change color.
 */
export const SizesAndStates: Story = {
  args: {},
  render: () => (
    <StoryCanvas>
      <StorySection label="Interactive sizes">
        <StoryRow style={{alignItems: 'flex-start'}}>
          <TogglePreview size="small" />
          <TogglePreview initialValue size="medium" />
          <TogglePreview size="large" />
          <TogglePreview initialValue size={48} />
        </StoryRow>
      </StorySection>
    </StoryCanvas>
  ),
};

/**
 * A switch that cannot be changed, on and off. The track is dimmed and a
 * press does nothing. Use it for a setting that depends on another one.
 */
export const Disabled: Story = {
  args: {},
  render: () => (
    <StoryRow style={{alignItems: 'flex-start'}}>
      <SwitchToggle accessibilityLabel="Email digest" disabled isOn />
      <SwitchToggle accessibilityLabel="Weekly report" disabled isOn={false} />
    </StoryRow>
  ),
};
