import React, {useState} from 'react';
import {View} from 'react-native';
import type {Meta, StoryObj} from '@storybook/react';

import {withThemeProvider} from '../../../../.storybook/decorators';
import {StoryText} from '../../../../.storybook/story-ui';

import {Button} from '../../uis/Button/Button';
import {Typography} from '../../uis/Typography/Typography';
import {BottomSheet, type BottomSheetProps} from './BottomSheet';
import ShareFileSheet from './BottomSheet.example';

const meta = {
  title: 'Feedback/BottomSheet',
  component: BottomSheet,
  decorators: [withThemeProvider],
  parameters: {
    docs: {
      description: {
        component:
          'A panel that slides up over the current view, for a short task or a set of choices. Keep `visible` in state and set it to `false` in `onDismiss`, which fires on a press outside, a drag down on the handle, Escape, the Android back button and the VoiceOver escape gesture. Set `dismissible={false}` when the user has to choose. The sheet is as tall as its content, up to 90% of the window, and keeps clear of the home indicator. Choose it over AlertDialog when the content is a list of choices or a small form and leaving without an answer is fine; choose Menu for a few actions that belong to one element, and Snackbar for a message that needs no answer.',
      },
      accessibility: [
        '- The sheet has the `dialog` role and is marked as modal (`aria-modal`, `accessibilityViewIsModal`), so VoiceOver leaves out the screen behind it.',
        '- Its name is `accessibilityLabel`. There is no fallback, so always pass one.',
        '- The area outside the sheet is a button named by `closeAccessibilityLabel`, "Close" by default. With `dismissible={false}` it is not a button: it has no role and no name, assistive technology does not reach it, and it is not a tab stop on the web.',
        '- It is dismissed by a press outside, a drag down on the handle, the Android back button, Escape on the web and the VoiceOver escape gesture. `dismissible={false}` turns all of them off, so the content must then offer a way to finish.',
        '- The handle is a drag target only. It has no role or name.',
        '- On the web, focus moves into the sheet when it opens: to the area outside, which closes it, or with `dismissible={false}` to the first control of the content. Tab stays inside the sheet while it is open, and focus returns to the element that had it when the sheet closes.',
        '- When the system asks for reduced motion, the sheet appears and disappears without sliding.',
      ].join('\n'),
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

/**
 * The sheet is open while `visible` is true. Set it to `false` in
 * `onDismiss`, and when the user picks something inside.
 */
export const Usage: Story = {
  render: () => <ShareFileSheet />,
};

/** Open the sheet, then change a control to see it respond. */
export const Playground: Story = {
  render: ({visible: _visible, onDismiss: _onDismiss, ...args}) => (
    <SheetDemo {...args} />
  ),
};

/**
 * `dismissible={false}` with no handle: a press outside, a drag, Escape and
 * the back button do nothing, and the sheet closes only when the user picks
 * an option. Use it when the next step needs an answer.
 */
export const RequiresAChoice: Story = {
  render: () => <SheetDemo dismissible={false} showHandle={false} />,
};
