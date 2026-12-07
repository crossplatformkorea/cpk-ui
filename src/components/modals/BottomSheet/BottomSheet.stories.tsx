import React, {useState} from 'react';
import {View} from 'react-native';
import type {Meta, StoryObj} from '@storybook/react';

import {withThemeProvider} from '../../../../.storybook/decorators';
import {StoryText} from '../../../../.storybook/story-ui';

import {Button} from '../../uis/Button/Button';
import {Typography} from '../../uis/Typography/Typography';
import {BottomSheet, type BottomSheetProps} from './BottomSheet';

const meta = {
  title: 'Feedback/BottomSheet',
  component: BottomSheet,
  decorators: [withThemeProvider],
  parameters: {
    docs: {
      description: {
        component:
          'A panel that slides up over the current view, for a short task or a set of choices. Keep `visible` in state and set it to `false` in `onDismiss`, which fires on a press outside, a drag down on the handle, Escape, the Android back button and the VoiceOver escape gesture. Set `dismissible={false}` when the user has to choose.',
      },
    },
  },
  args: {
    visible: false,
    dismissible: true,
    showHandle: true,
    backdropOpacity: 0.4,
    accessibilityLabel: 'Share options',
    onDismiss: () => {},
  },
} satisfies Meta<typeof BottomSheet>;

export default meta;

type Story = StoryObj<typeof meta>;

function SheetDemo(props: Partial<BottomSheetProps>) {
  const [visible, setVisible] = useState(false);
  const [choice, setChoice] = useState('nothing yet');

  const choose = (value: string) => {
    setChoice(value);
    setVisible(false);
  };

  return (
    <View style={{gap: 12, alignItems: 'flex-start'}}>
      <Button onPress={() => setVisible(true)} text="Open sheet" />
      <StoryText>Chose: {choice}</StoryText>
      <BottomSheet
        accessibilityLabel="Share options"
        {...props}
        onDismiss={() => setVisible(false)}
        visible={visible}
      >
        <View style={{gap: 12, paddingBottom: 8}}>
          <Typography.Heading5>Share this project</Typography.Heading5>
          <Button onPress={() => choose('Copy link')} text="Copy link" />
          <Button
            color="light"
            onPress={() => choose('Send by email')}
            text="Send by email"
          />
        </View>
      </BottomSheet>
    </View>
  );
}

export const Playground: Story = {
  render: ({visible: _visible, onDismiss: _onDismiss, ...args}) => (
    <SheetDemo {...args} />
  ),
};

export const RequiresAChoice: Story = {
  render: () => <SheetDemo dismissible={false} showHandle={false} />,
};
