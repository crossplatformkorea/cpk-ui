import React, {type ReactElement} from 'react';
import type {Meta, StoryObj} from '@storybook/react';
import {View} from 'react-native';

import {withThemeProvider} from '../../../../.storybook/decorators';
import {
  StoryCanvas,
  StoryHeader,
  StoryRow,
  StorySection,
} from '../../../../.storybook/story-ui';
import {useCPK} from '../../../providers';
import {Button} from '../../uis/Button/Button';
import {EditText} from '../../uis/EditText/EditText';
import {Icon} from '../../uis/Icon/Icon';
import {Typography} from '../../uis/Typography/Typography';
import type {AlertDialogSizeType} from './AlertDialog';
import DeleteDraftButton from './AlertDialog.example';

type AlertDialogBasicStoryProps = {
  pattern: 'confirmation' | 'destructive' | 'blocking' | 'spacious' | 'long';
  size: AlertDialogSizeType;
};

function AlertDialogBasicStory({
  pattern,
  size,
}: AlertDialogBasicStoryProps): ReactElement {
  const {alertDialog, theme} = useCPK();
  const openSpacious = () =>
    alertDialog.open({
      title: 'Transfer ownership',
      renderHeader: () => (
        <View style={{gap: 20, flexShrink: 0}}>
          <View
            style={{
              width: 64,
              height: 64,
              borderRadius: 32,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: theme.button.warning.bg,
            }}
          >
            <Icon name="Crown" size={32} color={theme.button.warning.text} />
          </View>
          <Typography.Heading5>Transfer ownership</Typography.Heading5>
        </View>
      ),
      renderBody: () => (
        <Typography.Body2>
          This cannot be undone. Make Alex the new owner?
        </Typography.Body2>
      ),
      backdropOpacity: 0.46,
      showCloseButton: false,
      closeOnTouchOutside: false,
      styles: {
        container: {
          flex: 0,
          flexBasis: 'auto',
          width: '88%',
          maxWidth: 360,
          paddingTop: 28,
          paddingBottom: 28,
          paddingLeft: 28,
          paddingRight: 28,
          borderRadius: 18,
        },
        bodyContainer: {marginTop: 12, marginBottom: 0},
        actionContainer: {
          marginTop: 32,
          justifyContent: 'flex-end',
          paddingRight: 0,
        },
      },
      renderActions: ({close}) => [
        <Button
          key="cancel"
          text="Cancel"
          type="text"
          color="light"
          style={{flex: 0, flexBasis: 'auto'}}
          styles={{text: {color: theme.text.label}}}
          onPress={close}
        />,
        <Button
          key="transfer"
          text="Transfer"
          type="text"
          color="warning"
          style={{flex: 0, flexBasis: 'auto'}}
          onPress={close}
        />,
      ],
    });
  const openConfirmation = () =>
    alertDialog.open({
      title: 'Publish this release?',
      body: 'The release will become available to everyone using the latest tag.',
      size,
      actions: [
        <Button
          color="light"
          key="cancel"
          onPress={() => alertDialog.close()}
          text="Cancel"
        />,
        <Button
          key="publish"
          onPress={() => alertDialog.close()}
          text="Publish"
        />,
      ],
    });
  const openDestructive = () =>
    alertDialog.open({
      title: 'Delete this project?',
      body: 'This removes the project and its release history. This action cannot be undone.',
      showCloseButton: false,
      size,
      // Two actions share a narrow phone's dialog, so their labels may take a
      // second line instead of being cut off.
      actions: [
        <Button
          color="light"
          key="cancel"
          numberOfLines={2}
          onPress={() => alertDialog.close()}
          text="Keep project"
        />,
        <Button
          color="danger"
          key="delete"
          numberOfLines={2}
          onPress={() => alertDialog.close()}
          text="Delete project"
        />,
      ],
    });

  const openLong = () =>
    alertDialog.open({
      title: 'Accept the terms?',
      body: Array.from(
        {length: 24},
        (_, index) =>
          `${index + 1}. The workspace keeps a copy of each release, and its members can read it until the workspace is closed.`,
      ).join('\n\n'),
      size,
      actions: [
        <Button
          color="light"
          key="decline"
          onPress={() => alertDialog.close()}
          text="Decline"
        />,
        <Button
          key="accept"
          onPress={() => alertDialog.close()}
          text="Accept"
        />,
      ],
    });

  return (
    <StoryCanvas>
      <StoryHeader
        description="Open each pattern to inspect focus, backdrop, actions, and dismissal behavior."
        title="Dialog patterns"
      />
      <StorySection label="Decision">
        <StoryRow>
          {pattern === 'spacious' ? (
            <Button onPress={openSpacious} text="Review ownership" />
          ) : pattern === 'confirmation' ? (
            <Button onPress={openConfirmation} text="Review publication" />
          ) : pattern === 'long' ? (
            <Button onPress={openLong} text="Read the terms" />
          ) : pattern === 'destructive' ? (
            <Button
              color="danger"
              onPress={openDestructive}
              text="Delete project"
            />
          ) : (
            <Button
              onPress={() =>
                alertDialog.open({
                  closeOnTouchOutside: false,
                  title: 'Set nickname',
                  // A field shows whether the card clears the software
                  // keyboard, including on short Android phones.
                  renderBody: () => (
                    <View style={{gap: 12}}>
                      <Typography.Body2>
                        Choose a unique handle. Outside taps do not dismiss this
                        dialog.
                      </Typography.Body2>
                      <EditText decoration="underline" label="Nickname" />
                    </View>
                  ),
                  actions: [
                    <Button
                      key="set"
                      onPress={() => alertDialog.close()}
                      text="Set"
                    />,
                  ],
                })
              }
              text="Open blocking dialog"
            />
          )}
        </StoryRow>
      </StorySection>
    </StoryCanvas>
  );
}

const meta = {
  title: 'Feedback/AlertDialog',
  component: AlertDialogBasicStory,
  parameters: {
    docs: {
      description: {
        component:
          'A dialog that stops the screen for a decision the user has to make before going on: confirming a deletion, publishing, discarding changes. It has no element of its own to render: `CpkProvider` mounts one, and any component below it opens the dialog with `useCPK().alertDialog.open({...})` and closes it with `alertDialog.close()`. `open()` takes `title`, `body`, `actions`, `size`, `showCloseButton`, `closeOnTouchOutside`, `backdropOpacity`, `accessibilityLabel`, `closeAccessibilityLabel` and `styles`, and the `renderHeader`, `renderBody` and `renderActions` slots for content of your own. The slots are called as functions while the dialog renders, so they cannot use hooks: render a component of your own from a slot when it needs state. Keep the title specific, say what will happen in the body, and keep the danger color for actions that cannot be undone. Choose BottomSheet for a set of choices or a short task the user may leave without deciding, Menu for the actions of one element, and Snackbar for a message that needs no answer.',
      },
      accessibility: [
        '- The dialog has the `alertdialog` role on the web and the `alert` role on iOS and Android. It is marked as modal (`aria-modal`, `accessibilityViewIsModal`), so VoiceOver leaves out the screen behind it.',
        '- Its name is `title` when that is a string, and `accessibilityLabel` otherwise, "Alert dialog" by default. Pass a string `title` even when `renderHeader` draws the heading.',
        '- The close button is a button named by `closeAccessibilityLabel`, "Close dialog" by default. Pass both labels translated in an application that is not in English.',
        '- It closes on the close button, a press outside it, the Android back button, Escape on the web and the VoiceOver escape gesture. `closeOnTouchOutside: false` turns off only the press outside.',
        '- The area outside the dialog is a target for the pointer only. It has no role and no name, assistive technology does not reach it, and it is not a tab stop.',
        '- On the web, focus moves into the dialog when it opens: to the close button, or, when `showCloseButton` is `false`, to the first action, or to a body that scrolls. Tab stays inside the dialog while it is open, and focus returns to the element that had it when the dialog closes.',
        '- On iOS and Android the dialog moves up when the keyboard opens, so a field and the actions below it stay in view.',
        '- A string `body` taller than the window scrolls between the title and the actions, which stay in view. On the web that text is then a tab stop, and the arrow keys scroll it.',
        '- The actions are yours: give each button a text label, and close the dialog in its `onPress`.',
      ].join('\n'),
    },
  },
  argTypes: {
    pattern: {
      control: 'radio',
      options: ['confirmation', 'destructive', 'blocking', 'spacious', 'long'],
    },
    size: {
      control: 'radio',
      options: ['small', 'medium', 'large', 14, 16, 18, 20],
      description:
        'Dialog size: "small" (14px title), "medium" (16px title), "large" (18px title), or custom number in pixels',
    },
  },
  decorators: [withThemeProvider],
} satisfies Meta<typeof AlertDialogBasicStory>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * Open the dialog from a press with `alertDialog.open()`, and close it from
 * each action with `alertDialog.close()`.
 */
export const Usage: Story = {
  // The example takes no props; the story type asks for the shared ones.
  args: {pattern: 'confirmation', size: 'medium'},
  render: () => <DeleteDraftButton />,
};

/**
 * A question with a safe answer and a primary one, for a step worth a pause
 * such as publishing. `size` scales the text, the padding and the spacing
 * together.
 */
export const Confirmation: Story = {
  args: {
    pattern: 'confirmation',
    size: 'medium',
  },
};

/**
 * A decision that cannot be undone. The danger color marks the action that
 * destroys something, and `showCloseButton: false` leaves the two labeled
 * actions as the only buttons.
 */
export const DestructiveDecision: Story = {
  args: {
    pattern: 'destructive',
    size: 'medium',
  },
};

/** The confirmation in the dark theme. The backdrop stays a black scrim. */
export const DarkConfirmation: Story = {
  args: {pattern: 'confirmation', size: 'medium'},
  globals: {theme: 'dark'},
};

/**
 * A dialog drawn with `renderHeader`, `renderBody` and `renderActions`, and a
 * card resized through `styles.container`. Use the slots when the design
 * needs an icon above the title or actions that do not share the width.
 */
export const SpaciousDecision: Story = {
  args: {pattern: 'spacious', size: 'medium'},
};

/**
 * A dialog with a field in `renderBody`. `closeOnTouchOutside: false` keeps a
 * stray press outside from discarding what was typed, and the card moves up
 * when the keyboard opens.
 */
export const BlockingWithField: Story = {
  args: {pattern: 'blocking', size: 'medium'},
};

/**
 * A `body` taller than the window. The card stops at 90% of the height and
 * the text scrolls inside it, so the title and the actions stay in view. Only
 * a string `body` scrolls by itself; put a scroll view in `renderBody` for
 * content of your own.
 */
export const LongBody: Story = {
  args: {pattern: 'long', size: 'medium'},
};
