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

const meta = {
  title: 'Feedback/Menu',
  component: Menu,
  decorators: [withThemeProvider],
  parameters: {
    docs: {
      description: {
        component:
          'A short list of actions that opens next to the element that triggers it. Wrap the trigger (the wrapper takes its place in the layout, so alignment and margins go on `styles.anchor`), keep `visible` in state, and set it to `false` in `onDismiss`, which fires when an action is chosen and when the user leaves the menu. The menu stays inside the window and flips to the other side when there is no room. On the web the arrow keys, Home and End move between actions.',
      },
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

export const Playground: Story = {
  render: ({placement}) => <MenuDemo placement={placement} />,
};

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
