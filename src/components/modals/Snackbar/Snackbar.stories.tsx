import React, {useState, type ReactElement} from 'react';
import type {Meta, StoryObj} from '@storybook/react';
import {useCPK} from '../../../providers';
import {Button} from '../../uis/Button/Button';
import {withThemeProvider} from '../../../../.storybook/decorators';
import {
  StoryCanvas,
  StoryHeader,
  StoryRow,
  StorySection,
} from '../../../../.storybook/story-ui';
import {SnackbarTimer, type SnackbarSizeType} from './Snackbar';
import NotificationSettings from './Snackbar.example';
import {Typography} from '../../uis/Typography/Typography';

type SnackbarBasicStoryProps = {
  pattern: 'status' | 'undo';
  size: SnackbarSizeType;
};

function SnackbarBasicStory({
  pattern,
  size,
}: SnackbarBasicStoryProps): ReactElement {
  const {snackbar} = useCPK();
  const [components, setComponents] = useState(3);

  return (
    <StoryCanvas>
      <StoryHeader
        description="Trigger a notice to inspect timing, placement, and optional actions."
        title="Feedback messages"
      />
      <StorySection label="Scenario">
        <StoryRow>
          {pattern === 'status' ? (
            <>
              <Button
                color="success"
                onPress={() =>
                  snackbar.open({
                    color: 'success',
                    size,
                    text: 'Release settings saved',
                  })
                }
                text="Show success"
              />
              <Button
                color="info"
                onPress={() =>
                  snackbar.open({
                    color: 'info',
                    size,
                    text: 'A new package version is available',
                  })
                }
                text="Show information"
              />
            </>
          ) : (
            <Button
              disabled={components === 0}
              onPress={() => {
                setComponents((count) => count - 1);
                snackbar.open({
                  actionText: 'Undo',
                  // Puts back what the press removed.
                  onActionPress: () => setComponents((count) => count + 1),
                  size,
                  text: 'Component removed from the release',
                  timer: SnackbarTimer.LONG,
                });
              }}
              text="Remove component"
            />
          )}
        </StoryRow>
        {pattern === 'undo' ? (
          // The result of Undo is on the page, not in the snackbar, so the
          // page announces it. react-native-web renders this prop as
          // `aria-live`.
          <Typography.Body2 accessibilityLiveRegion="polite">
            {`Components in the release: ${components}`}
          </Typography.Body2>
        ) : null}
      </StorySection>
    </StoryCanvas>
  );
}

function ScreenBehindStory(): ReactElement {
  const {snackbar} = useCPK();
  const [count, setCount] = useState(0);

  return (
    <StoryCanvas>
      <StoryHeader
        description="Show a notice, then keep pressing the counter. The screen behind must stay interactive while the snackbar remains visible above it."
        title="Screen behind stays interactive"
      />
      <StorySection label="Scenario">
        <StoryRow>
          <Button
            onPress={() =>
              snackbar.open({
                text: 'Release settings saved',
                timer: SnackbarTimer.LONG,
              })
            }
            testID="snackbar-open-button"
            text="Show snackbar"
          />
          <Button
            onPress={() => setCount((value) => value + 1)}
            testID="snackbar-behind-button"
            text="Press behind"
            type="outlined"
          />
        </StoryRow>
        <Typography.Body2 testID="snackbar-behind-count">
          {`Pressed ${count} times`}
        </Typography.Body2>
      </StorySection>
    </StoryCanvas>
  );
}

const meta = {
  title: 'Feedback/Snackbar',
  component: SnackbarBasicStory,
  parameters: {
    docs: {
      description: {
        component:
          'A short message at the bottom of the screen that confirms what just happened and goes away by itself: saved, sent, copied. It has no element of its own to render: `CpkProvider` mounts one, and any component below it shows the message with `useCPK().snackbar.open({...})`. `open()` takes `text`, `color`, `actionText`, `onActionPress`, `timer`, `size` and `styles`, and the `snackbarConfig` prop of `CpkProvider` sets defaults for every call. One snackbar shows at a time, and a new one replaces it. The screen behind stays usable while it is up. Keep the message to one short sentence. Choose AlertDialog when the user has to answer before going on, and BottomSheet when there are choices to make; a snackbar is for news the user may miss without harm.',
      },
      accessibility: [
        '- The snackbar has the `alert` role and takes its name from `text`.',
        '- On Android and the web it is a polite live region (`accessibilityLiveRegion="polite"`), which a screen reader announces without moving focus.',
        '- It is not a modal. Focus stays where it was, and the screen behind keeps taking touches and keys.',
        '- Without `actionText`, the X button is a button named by `closeAccessibilityLabel`, "Dismiss notification" by default. Pass it translated in an application that is not in English. With `actionText`, the button is named by that text.',
        '- The snackbar announces its own message only. When its action changes something on the page, as Undo does, make what changed a polite live region (`accessibilityLiveRegion="polite"`), or say it in a new message, so a screen reader user hears the result. iOS has no live regions: there, call `AccessibilityInfo.announceForAccessibility()` from `onActionPress`.',
        '- It closes by itself after `timer` milliseconds, 2000 by default, and the timer does not wait for a screen reader. Give a message that matters, or one with an action, a longer `timer`. Do not put information in a snackbar that the user cannot find anywhere else, and do not make its action the only way to undo a change.',
        '- When the system asks for reduced motion, it appears and disappears without fading.',
      ].join('\n'),
    },
  },
  argTypes: {
    pattern: {
      control: 'radio',
      options: ['status', 'undo'],
    },
    size: {
      control: 'radio',
      options: ['small', 'medium', 'large', 12, 14, 16, 18],
      description:
        'Snackbar size: "small" (12px text), "medium" (14px text), "large" (16px text), or custom number in pixels',
    },
  },
  decorators: [withThemeProvider],
} satisfies Meta<typeof SnackbarBasicStory>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * Call `snackbar.open()` after the work is done, with the result as `text`.
 * `actionText` and `onActionPress` offer a way back, and `timer` sets how
 * long the snackbar stays.
 */
export const Usage: Story = {
  // The example takes no props; the story type asks for the shared ones.
  args: {pattern: 'status', size: 'medium'},
  render: () => <NotificationSettings />,
};

/**
 * A success and an information message. Use `color` to match the kind of
 * news, and `size` to scale the text and padding.
 */
export const StatusMessages: Story = {
  args: {
    pattern: 'status',
    size: 'medium',
  },
};

/**
 * `actionText` puts a text button in place of the X. Pressing it calls
 * `onActionPress`, which here puts the removed component back, and then
 * closes the snackbar. The count under the button is a polite live region,
 * so a screen reader reads the new count after Undo.
 */
export const UndoAction: Story = {
  args: {
    pattern: 'undo',
    size: 'medium',
  },
};

export const ScreenBehindStaysInteractive: Story = {
  args: {
    pattern: 'status',
    size: 'medium',
  },
  parameters: {
    docs: {
      description: {
        story:
          'The snackbar is a touch-transparent overlay rather than a Modal window: only its own surface takes touches, so the counter keeps counting while the notice is shown.',
      },
    },
  },
  render: () => <ScreenBehindStory />,
};
