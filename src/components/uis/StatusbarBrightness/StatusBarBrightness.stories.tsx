import React from 'react';
import {View} from 'react-native';
import type {Meta, StoryObj} from '@storybook/react';

import {withThemeProvider} from '../../../../.storybook/decorators';
import {
  StoryCanvas,
  StorySection,
  StorySurface,
  StoryText,
} from '../../../../.storybook/story-ui';
import {useTheme} from '../../../providers/ThemeProvider';

import type {StatusBarBrightnessProps} from './StatusBarBrightness';
import {StatusBarBrightness} from './StatusBarBrightness';
import HomeScreen from './StatusBarBrightness.example';

function StatusBarPreview({type}: StatusBarBrightnessProps) {
  const {themeType} = useTheme();
  const resolvedType =
    type ?? (themeType === 'light' ? 'dark-content' : 'light-content');

  return (
    <StoryCanvas>
      <StatusBarBrightness type={type} />
      <StorySection label="Resolved appearance">
        <StorySurface>
          <StoryText>Theme: {themeType}</StoryText>
          <StoryText>Bar style: {resolvedType}</StoryText>
        </StorySurface>
      </StorySection>
    </StoryCanvas>
  );
}

const meta = {
  title: 'System/StatusBarBrightness',
  component: StatusBarBrightness,
  decorators: [withThemeProvider],
  parameters: {
    docs: {
      description: {
        component:
          'Keeps the clock and the icons of the system status bar readable on the current theme: dark on the light theme, light on the dark theme. Render one near the root of the application, or one in a screen, and it follows the theme when the user switches it. Pass `type` to override the choice on a screen whose top is a photo or a brand color. It draws nothing itself. Use the `StatusBar` of React Native directly when you also need to hide the bar or set its background. A browser has no status bar, so on the web the component does nothing; the stories below print the style it resolves instead.',
      },
      accessibility: [
        '- The component renders no view of its own: it has no role and no name, and takes no focus or touches.',
        '- It only sets the color of the system clock and icons. Without `type` it picks dark icons on the light theme and light icons on the dark theme, which keeps them readable on the theme background.',
        '- With `type`, the contrast is up to the application: choose the style that reads against what the screen draws behind the status bar.',
        '- The status bar remains a system element. A screen reader reads it as the system provides it.',
      ].join('\n'),
    },
  },
  argTypes: {
    type: {
      control: 'select',
      options: ['default', 'light-content', 'dark-content'],
    },
  },
} satisfies Meta<typeof StatusBarBrightness>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * A screen that renders the component once, without props. The status bar
 * icons follow the theme from then on.
 */
export const Usage: Story = {
  render: () => (
    <View style={{height: 160, maxWidth: 360}}>
      <HomeScreen />
    </View>
  ),
};

/**
 * No `type`: the bar style follows the theme. Switch the theme in the
 * toolbar to see the resolved style change.
 */
export const Automatic: Story = {
  render: (args) => <StatusBarPreview {...args} />,
};

/**
 * `type="light-content"` keeps the icons light on both themes, for a screen
 * with a dark image or color behind the status bar.
 */
export const Explicit: Story = {
  args: {type: 'light-content'},
  render: (args) => <StatusBarPreview {...args} />,
};
