import React, {useState} from 'react';
import type {PressableProps} from 'react-native';
import {View} from 'react-native';
import type {Meta, StoryObj} from '@storybook/react';

import {withThemeProvider} from '../../../../.storybook/decorators';
import {
  StoryCanvas,
  StorySection,
  StorySurface,
  StoryText,
} from '../../../../.storybook/story-ui';

import {CustomPressable} from './CustomPressable';
import MuteNotificationsRow from './CustomPressable.example';

function InteractionPreview({
  disabled,
  hitSlop,
}: Pick<PressableProps, 'disabled' | 'hitSlop'>) {
  const [presses, setPresses] = useState(0);

  return (
    <StorySurface>
      <CustomPressable
        accessibilityLabel="Press feedback: count this press"
        disabled={disabled}
        hitSlop={hitSlop}
        onPress={() => setPresses((count) => count + 1)}
        style={{padding: 14}}
      >
        <StoryText>Press feedback</StoryText>
      </CustomPressable>
      <StoryText>
        Pressed {presses} {presses === 1 ? 'time' : 'times'}
      </StoryText>
    </StorySurface>
  );
}

const meta = {
  title: 'Actions/CustomPressable',
  component: CustomPressable,
  decorators: [withThemeProvider],
  parameters: {
    docs: {
      description: {
        component:
          'A React Native `Pressable` with the press feedback of the library: a ripple clipped to its shape on Android and a lower opacity on iOS and the web. It has the `button` role and a small hit slop by default and takes every `Pressable` prop. Use it to make your own content pressable, such as a row or a tile. For a labeled command use Button, and for an icon command use IconButton.',
      },
      accessibility: [
        '- The role is `button` unless you pass another `accessibilityRole`.',
        '- The component sets no name. A screen reader reads the text inside it; pass an `accessibilityLabel` when the content is an icon or an image, or when the text alone does not say what pressing does.',
        '- `disabled` stops presses and is reported as the disabled state. Dim the content yourself: the component does not change how a disabled target looks.',
        '- On the web it takes focus with Tab and is pressed with Enter or Space. A disabled target leaves the tab order.',
        '- The component sets no minimum size. On iOS and Android the default hit slop extends the touch area 4 points above and below and 6 at the sides; the web has no hit slop. Give the target at least 44 points of height through padding.',
        '- Press feedback is the system ripple on Android and an instant change of opacity elsewhere. The component runs no animation of its own.',
      ].join('\n'),
    },
  },
} satisfies Meta<typeof CustomPressable>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * A row that changes when it is pressed. The text inside the row is its
 * accessible name, and the icon follows the state.
 */
export const Usage: Story = {
  render: () => (
    <View style={{maxWidth: 360}}>
      <MuteNotificationsRow />
    </View>
  ),
};

/**
 * Press the target to see the feedback and the count. The `disabled` and
 * `hitSlop` controls reach the target.
 */
export const Interaction: Story = {
  render: ({disabled, hitSlop}) => (
    <StoryCanvas>
      <StorySection label="Pressed state and hit slop">
        <InteractionPreview disabled={disabled} hitSlop={hitSlop} />
      </StorySection>
    </StoryCanvas>
  ),
};

/**
 * A target that takes no presses. The component does not dim it, so the
 * story lowers the opacity in `style`.
 */
export const Disabled: Story = {
  render: () => (
    <StoryCanvas>
      <StorySection label="Unavailable action">
        <StorySurface>
          <CustomPressable
            accessibilityLabel="Unavailable action"
            disabled
            onPress={() => {}}
            style={{opacity: 0.45, padding: 14}}
          >
            <StoryText>Unavailable action</StoryText>
          </CustomPressable>
        </StorySurface>
      </StorySection>
    </StoryCanvas>
  ),
};

export const FilledCircle: Story = {
  render: () => (
    <CustomPressable
      accessibilityLabel="Circular action"
      onPress={() => {}}
      hitSlop={0}
      style={{
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: '#03C75A',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <StoryText>+</StoryText>
    </CustomPressable>
  ),
  parameters: {
    docs: {
      description: {
        story:
          'The Android foreground ripple remains visible over the fill and clipped to its circle; hit slop does not enlarge visual feedback.',
      },
    },
  },
};
