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
import type {SnackbarSizeType} from './Snackbar';
import {SnackbarTimer} from './const';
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
              onPress={() =>
                snackbar.open({
                  actionText: 'Undo',
                  size,
                  text: 'Component removed from the release',
                })
              }
              text="Remove component"
            />
          )}
        </StoryRow>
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
          'Transient feedback presented above application content through useCPK(). Use a short message, add an action only when it can immediately reverse or continue the operation, and avoid stacking notices.',
      },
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

export const StatusMessages: Story = {
  args: {
    pattern: 'status',
    size: 'medium',
  },
};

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
