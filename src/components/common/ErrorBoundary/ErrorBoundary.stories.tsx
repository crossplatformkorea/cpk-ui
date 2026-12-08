import React from 'react';
import type {Meta, StoryObj} from '@storybook/react';

import {withThemeProvider} from '../../../../.storybook/decorators';
import {
  StoryCanvas,
  StorySection,
  StorySurface,
  StoryText,
} from '../../../../.storybook/story-ui';
import {ErrorBoundary} from './ErrorBoundary';
import ReportScreen from './ErrorBoundary.example';

class FailedBoundaryPreview extends ErrorBoundary {
  constructor(props: React.ComponentProps<typeof ErrorBoundary>) {
    super(props);
    this.state = {
      error: new Error('Preview failure'),
      hasError: true,
    };
  }
}

function BoundaryPreview({customFallback}: {customFallback?: boolean}) {
  return (
    <StoryCanvas>
      <StorySection
        label={customFallback ? 'Custom fallback' : 'Default fallback'}
      >
        <FailedBoundaryPreview
          fallback={
            customFallback ? (
              <StorySurface>
                <StoryText>Custom recovery content</StoryText>
              </StorySurface>
            ) : undefined
          }
        >
          <StoryText>Child content</StoryText>
        </FailedBoundaryPreview>
      </StorySection>
    </StoryCanvas>
  );
}

function HealthyBoundaryPreview() {
  return (
    <StoryCanvas>
      <StorySection label="Healthy subtree">
        <ErrorBoundary>
          <StorySurface>
            <StoryText>Child content is rendering normally.</StoryText>
          </StorySurface>
        </ErrorBoundary>
      </StorySection>
    </StoryCanvas>
  );
}

const meta = {
  title: 'Feedback/ErrorBoundary',
  component: ErrorBoundary,
  decorators: [withThemeProvider],
  parameters: {
    docs: {
      description: {
        component:
          'Catches an error thrown while the components below it render, and shows a fallback in their place, so one broken part does not take the whole screen down. Without a `fallback` it shows a default panel; with `fallback={null}` it shows nothing. Wrap the parts of a screen that can fail on their own, such as a chart, a feed or a preview, and report the error in `onError`. Like every React error boundary, it does not catch errors thrown in event handlers or in asynchronous code. The boundary keeps showing the fallback until it is remounted: change its `key` to show the original content again.',
      },
      accessibility: [
        '- The default fallback is two lines of plain text: "Something went wrong" and the message of the error, or "An unexpected error occurred" when the error has none. The text is English and cannot be translated: pass a `fallback` of your own in another language.',
        '- The default fallback has the `alert` role and is an assertive live region, so a screen reader on the web or on Android announces it when it replaces the content. A `fallback` of your own gets neither: give it `role="alert"` if the failure should be announced.',
        '- `fallback={null}` shows nothing in place of the failed content, and nothing is announced.',
        '- The default fallback uses fixed colors in both themes, so that it can render when the provider is what failed. Its text has a contrast of more than 6:1 against its background.',
        '- Focus is not moved when the fallback replaces the content. A `fallback` with a retry button gives the user a way on.',
      ].join('\n'),
    },
  },
  args: {
    children: null,
  },
} satisfies Meta<typeof ErrorBoundary>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * Wrap the part that can fail, pass what to show in its place, and change
 * the `key` to try again. Press the second button to make the report throw.
 */
export const Usage: Story = {
  render: () => <ReportScreen />,
};

/** While nothing throws, the boundary renders its children unchanged. */
export const Healthy: Story = {
  render: () => <HealthyBoundaryPreview />,
};

/**
 * What the boundary shows after an error when there is no `fallback`: a
 * plain panel with the message of the error. It is a last resort for a
 * failure nobody planned for.
 */
export const DefaultFallback: Story = {
  render: () => <BoundaryPreview />,
};

/**
 * A `fallback` of your own replaces the failed content. Use it to match the
 * screen, translate the text and offer a way to retry.
 */
export const CustomFallback: Story = {
  render: () => <BoundaryPreview customFallback />,
};
