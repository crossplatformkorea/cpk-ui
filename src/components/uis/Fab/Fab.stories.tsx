import React, {type ReactElement, useState} from 'react';
import {View, Text} from 'react-native';
import {styled} from 'kstyled';
import type {Meta, StoryObj} from '@storybook/react';
import {action} from 'storybook/actions';
import {withThemeProvider} from '../../../../.storybook/decorators';
import {Fab, type FabProps} from './Fab';
import NewNoteActions from './Fab.example';
import type {IconName} from '../Icon/Icon';

const Container = styled(View)`
  position: relative;
  height: 500px;
  width: 100%;
`;

const InfoText = styled(Text)`
  position: absolute;
  top: 20px;
  left: 20px;
  color: ${({theme}) => theme.text.basic};
  font-size: 16px;
`;

// The story keeps `isActive` in state, as an application does, so the two
// press handlers and `isActive` are its own and the other props pass through.
function FabInteractiveStory(props: Partial<FabProps>): ReactElement {
  const [isActive, setIsActive] = useState(false);
  const [lastPressed, setLastPressed] = useState<string>('');

  const handleFabPress = () => {
    const newState = !isActive;
    setIsActive(newState);
    props.onPressFab?.();
    action('FAB Toggled')({isActive: newState});
  };

  const handleItemPress = (icon?: IconName) => {
    setLastPressed(icon || '');
    setIsActive(false);
    props.onPressItem?.(icon);
    action('FAB Item Pressed')({icon});
  };

  return (
    <Container>
      <InfoText>
        {isActive ? 'FAB is open' : 'FAB is closed'}
        {lastPressed && `\nLast pressed: ${lastPressed}`}
      </InfoText>
      <Fab
        icons={['MagnifyingGlass', 'Heart', 'Gear']}
        animationDuration={300}
        fabIcon="Plus"
        {...props}
        isActive={isActive}
        onPressFab={handleFabPress}
        onPressItem={handleItemPress}
      />
    </Container>
  );
}

const FAB_DOCS =
  'A round button that floats over the bottom corner of a screen and, when pressed, spreads a short column of related actions above it. Keep `isActive` in state and flip it in `onPressFab`; the component does not open itself. Each action shows an icon alone, so keep the list to a few that are recognized by sight, and give each an `accessibilityLabel` for the people who cannot see it. For a single icon command in the flow of the page, use IconButton; for a longer list of named commands, use Menu.';

const meta = {
  title: 'Actions/Fab',
  component: Fab,
  render: (args) => <FabInteractiveStory {...args} />,
  parameters: {
    docs: {
      description: {
        component: FAB_DOCS,
      },
      accessibility: [
        '- The main button has the `button` role and reports whether the actions are expanded. Its name is "Open actions" while closed and "Close actions" while open. Pass `labels` to translate or replace the two names.',
        '- Each action is a `button`. An entry of `icons` that is an object is named by its `accessibilityLabel`; a plain icon name is announced as that name, such as "MagnifyingGlass", so give each action a label that says what it does.',
        '- An `accessibilityLabel` in `iconButtonProps` names the main button and every action without a label of its own alike. `labels` and the label of an entry come before it.',
        '- While the actions are closed they are disabled, take no touches and are hidden from assistive technology.',
        '- On the web the main button takes focus with Tab and is toggled with Enter or Space. The open actions follow it in the focus order and in the reading order, nearest first.',
        '- Each button is the icon plus 12 points of padding on every side: 48 points across at the default `medium` size. A `small` button is 40 points across and takes touches on 44 points.',
        '- The rotation and the slide run for `animationDuration`. When the device asks for reduced motion the actions appear and disappear without them.',
      ].join('\n'),
    },
  },
  args: {
    onPressFab: action('onPressFab'),
  },
  argTypes: {
    buttonSize: {
      control: 'radio',
      options: ['small', 'medium', 'large', 16, 20, 24, 32],
    },
    // The story owns the open state; see FabInteractiveStory.
    isActive: {control: false},
  },
  decorators: [withThemeProvider],
} satisfies Meta<typeof Fab>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * A floating button that offers three ways to start a note. The open state
 * lives in the screen, and choosing an action closes the list. Each action
 * has an `accessibilityLabel`, and `labels` names the main button.
 */
export const Usage: Story = {
  render: () => (
    <View style={{height: 420}}>
      <NewNoteActions />
    </View>
  ),
};

/** Press the button to open the actions, and an action to close them. */
export const Basic: Story = {
  args: {
    buttonSize: 'medium',
  },
};

/**
 * The `small` button size, for a dense screen where the default would cover
 * too much of the content.
 */
export const Compact: Story = {
  args: {
    buttonSize: 'small',
  },
};
