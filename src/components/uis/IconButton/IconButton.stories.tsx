import React from 'react';
import {action} from 'storybook/actions';
import type {Meta, StoryObj} from '@storybook/react';

import {withThemeProvider} from '../../../../.storybook/decorators';
import {
  StoryCanvas,
  StoryRow,
  StorySection,
} from '../../../../.storybook/story-ui';

import {IconButton} from './IconButton';
import ArticleToolbar from './IconButton.example';

const onPress = action('onPress');

const meta = {
  title: 'Actions/IconButton',
  component: IconButton,
  decorators: [withThemeProvider],
  parameters: {
    docs: {
      description: {
        component:
          'A round command that shows an icon and no text, for toolbars, list rows and other places where a label does not fit. It has the three types and seven colors of Button, a spinner for `loading`, and a `size` that sets the icon. Always give it an `accessibilityLabel`. When there is room for words, use Button; for a floating main action that opens more actions, use Fab.',
      },
      accessibility: [
        '- The button has the `button` role. Its name is the `accessibilityLabel`. Without one it is announced by the name of `icon`, such as "MagnifyingGlass", and with `iconElement` it has no name at all, so always supply a label that says what the button does.',
        '- It reports itself as disabled when `disabled` is set and while `loading` is on, and as busy while `loading` is on.',
        '- On the web it takes focus with Tab and is pressed with Enter or Space. A disabled or loading button leaves the tab order.',
        '- The button is the icon plus 12 points of padding on every side: 40 points across at `small`, 48 at `medium` and 56 at `large`. A button under 44 points across takes touches on 44 points on every platform, without being drawn larger. Android also reaches 4 points above and below and 6 at the sides of every size. With an `iconElement` the size is not known from `size`: the button measures the surface it draws and brings each side under 44 points to 44. A `hitSlop` in `touchableHighlightProps` replaces all of this: the button then takes touches only as far as that slop reaches, and a parent view that wraps it tightly cuts the slop off.',
        '- The 44 point target reaches into the space around the button, also where a parent view wraps it tightly. A parent that clips its overflow cuts that part off.',
        '- A disabled button draws its icon in the disabled text color, so it does not look pressable.',
        '- Press feedback is a change of opacity on iOS and the web and a ripple on Android. The button has no animation of its own to reduce.',
      ].join('\n'),
    },
  },
  args: {
    accessibilityLabel: 'Search',
    color: 'primary',
    icon: 'MagnifyingGlass',
    onPress,
    size: 'medium',
    type: 'solid',
  },
  argTypes: {
    color: {
      control: 'select',
      options: [
        'primary',
        'secondary',
        'success',
        'warning',
        'danger',
        'info',
        'light',
      ],
    },
    size: {
      control: 'radio',
      options: ['small', 'medium', 'large', 40],
    },
    type: {
      control: 'radio',
      options: ['solid', 'outlined', 'text'],
    },
  },
} satisfies Meta<typeof IconButton>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * Two toggles in a toolbar. Each `accessibilityLabel` says what pressing the
 * button does, and changes with the state.
 */
export const Usage: Story = {
  render: () => <ArticleToolbar />,
};

/** Change a control to see the button respond. */
export const Playground: Story = {};

/**
 * The three types, the named sizes beside a numeric one, and a button as it
 * is idle, disabled and loading.
 */
export const Variants: Story = {
  render: () => (
    <StoryCanvas>
      <StorySection label="Styles">
        <StoryRow>
          <IconButton icon="MagnifyingGlass" onPress={onPress} type="solid" />
          <IconButton
            icon="MagnifyingGlass"
            onPress={onPress}
            type="outlined"
          />
          <IconButton icon="MagnifyingGlass" onPress={onPress} type="text" />
        </StoryRow>
      </StorySection>
      <StorySection label="Sizes">
        <StoryRow>
          <IconButton icon="Bell" onPress={onPress} size="small" />
          <IconButton icon="Bell" onPress={onPress} size="medium" />
          <IconButton icon="Bell" onPress={onPress} size="large" />
          <IconButton icon="Bell" onPress={onPress} size={40} />
        </StoryRow>
      </StorySection>
      <StorySection label="States">
        <StoryRow>
          <IconButton icon="Check" onPress={onPress} />
          <IconButton disabled icon="Check" onPress={onPress} />
          <IconButton icon="Check" loading onPress={onPress} />
        </StoryRow>
      </StorySection>
    </StoryCanvas>
  ),
};

/**
 * `color` fills a solid button, and draws the border and the icon of an
 * outlined one and the icon of a text one. A disabled button of any type
 * grays its icon.
 */
export const Colors: Story = {
  render: () => (
    <StoryCanvas>
      <StorySection label="Danger">
        <StoryRow>
          <IconButton
            accessibilityLabel="Delete"
            color="danger"
            icon="Trash"
            onPress={onPress}
            type="solid"
          />
          <IconButton
            accessibilityLabel="Delete"
            color="danger"
            icon="Trash"
            onPress={onPress}
            type="outlined"
          />
          <IconButton
            accessibilityLabel="Delete"
            color="danger"
            icon="Trash"
            onPress={onPress}
            type="text"
          />
        </StoryRow>
      </StorySection>
      <StorySection label="Disabled">
        <StoryRow>
          <IconButton
            accessibilityLabel="Delete"
            color="danger"
            disabled
            icon="Trash"
            onPress={onPress}
            type="solid"
          />
          <IconButton
            accessibilityLabel="Delete"
            color="danger"
            disabled
            icon="Trash"
            onPress={onPress}
            type="outlined"
          />
          <IconButton
            accessibilityLabel="Delete"
            color="danger"
            disabled
            icon="Trash"
            onPress={onPress}
            type="text"
          />
        </StoryRow>
      </StorySection>
    </StoryCanvas>
  ),
};

export const CircularPressFeedback: Story = {
  args: {icon: 'Plus', type: 'text', onPress},
  parameters: {
    docs: {
      description: {
        story:
          'A transparent icon action uses a circular Material ripple on Android, without a rectangular background.',
      },
    },
  },
};
