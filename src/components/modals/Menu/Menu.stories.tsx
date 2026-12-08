import React, {useState} from 'react';
import {View} from 'react-native';
import type {Meta, StoryObj} from '@storybook/react';

import {withThemeProvider} from '../../../../.storybook/decorators';
import {
  StoryCanvas,
  StorySection,
  StoryText,
} from '../../../../.storybook/story-ui';

import {Button} from '../../uis/Button/Button';
import {Icon} from '../../uis/Icon/Icon';
import {Menu, type MenuPlacement} from './Menu';
import DocumentActions from './Menu.example';

const meta = {
  title: 'Feedback/Menu',
  component: Menu,
  decorators: [withThemeProvider],
  parameters: {
    docs: {
      description: {
        component:
          'A short list of actions that opens next to the element that triggers it. Wrap the trigger (the wrapper takes its place in the layout, so alignment and margins go on `styles.anchor`), keep `visible` in state, and set it to `false` in `onDismiss`, which fires when an action is chosen and when the user leaves the menu. The menu stays inside the window and flips to the other side when there is no room. On the web the arrow keys, Home and End move between actions. Choose it for two to six actions that belong to one element, such as the row or card the trigger sits in; choose BottomSheet when the choices need a title, descriptions or more room, and AlertDialog when the user must answer before going on.',
      },
      accessibility: [
        '- The panel has the `menu` role and is named by `accessibilityLabel`. There is no fallback, so pass one.',
        '- Each action has the `menuitem` role and is named by its `text`. A disabled action is reported as disabled and cannot be chosen.',
        '- Each action is at least 44 points tall.',
        '- On the web, focus moves to the first enabled action when the menu opens. The up and down arrow keys move between enabled actions and wrap at the ends, Home and End go to the first and the last, and Enter or Space chooses the focused action.',
        '- On the web, Tab stays inside the menu while it is open, and focus returns to the element that had it when the menu closes.',
        '- It is dismissed by choosing an action, a press outside, the Android back button, Escape on the web and the VoiceOver escape gesture. The area outside is not exposed to assistive technology.',
        '- The panel is marked with `accessibilityViewIsModal`, so VoiceOver leaves out the screen behind it.',
        '- When the system asks for reduced motion, the menu appears without fading in.',
        '- The trigger is yours. Menu adds nothing to it: give it a name, and report that it opens a menu if your design needs that announced.',
      ].join('\n'),
    },
  },
  args: {
    visible: false,
    placement: 'bottom-start',
    accessibilityLabel: 'Project actions',
    items: [],
    onDismiss: () => {},
    children: null,
  },
  argTypes: {
    placement: {
      control: 'select',
      options: ['bottom-start', 'bottom-end', 'top-start', 'top-end'],
    },
  },
} satisfies Meta<typeof Menu>;

export default meta;

type Story = StoryObj<typeof meta>;

function MenuDemo({
  placement,
  label = 'Actions',
}: {
  placement?: MenuPlacement;
  label?: string;
}) {
  const [visible, setVisible] = useState(false);
  const [last, setLast] = useState('nothing yet');

  return (
    <View style={{gap: 8, alignItems: 'flex-start'}}>
      <Menu
        accessibilityLabel="Project actions"
        items={[
          {
            text: 'Rename',
            startElement: <Icon name="PencilSimple" size={18} />,
            onPress: () => setLast('Rename'),
          },
          {
            text: 'Share',
            startElement: <Icon name="ShareNetwork" size={18} />,
            onPress: () => setLast('Share'),
          },
          {
            text: 'Archive',
            startElement: <Icon name="Archive" size={18} />,
            disabled: true,
          },
          {
            text: 'Delete',
            startElement: <Icon name="Trash" size={18} />,
            destructive: true,
            onPress: () => setLast('Delete'),
          },
        ]}
        onDismiss={() => setVisible(false)}
        placement={placement}
        visible={visible}
      >
        <Button onPress={() => setVisible(true)} text={label} />
      </Menu>
      <StoryText>Chose: {last}</StoryText>
    </View>
  );
}

/**
 * Wrap the trigger in the menu, open it from the trigger's `onPress`, and
 * close it in `onDismiss`. Each action runs its own `onPress`.
 */
export const Usage: Story = {
  render: () => <DocumentActions />,
};

/**
 * Open the menu, then change `placement`. The list has icons, a disabled
 * action and a destructive one.
 */
export const Playground: Story = {
  render: ({placement}) => <MenuDemo placement={placement} />,
};

/**
 * The menu below or above the trigger, lined up with its start or end edge.
 * Pick the side with more room; the menu flips when the other side is the
 * only one that fits.
 */
export const Placements: Story = {
  render: () => (
    <StoryCanvas>
      <StorySection label="Below, lined up with the start or the end edge">
        <View style={{flexDirection: 'row', gap: 24}}>
          <MenuDemo label="bottom-start" placement="bottom-start" />
          <MenuDemo label="bottom-end" placement="bottom-end" />
        </View>
      </StorySection>
      <StorySection label="Above (flips below when there is no room)">
        <MenuDemo label="top-start" placement="top-start" />
      </StorySection>
    </StoryCanvas>
  ),
};
