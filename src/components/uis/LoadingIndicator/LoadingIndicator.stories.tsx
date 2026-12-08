import React from 'react';
import {View} from 'react-native';
import type {Meta, StoryObj} from '@storybook/react';
import {withThemeProvider} from '../../../../.storybook/decorators';
import {
  StoryCanvas,
  StoryRow,
  StorySection,
  StoryStack,
  StoryText,
} from '../../../../.storybook/story-ui';
import {useTheme} from '../../../providers/ThemeProvider';
import {LoadingIndicator} from './LoadingIndicator';
import InboxRefresh from './LoadingIndicator.example';

/** A loading mark of the product's own, in the theme's primary color. */
function ProductMark(): React.JSX.Element {
  const {theme} = useTheme();

  return (
    <View
      style={{
        backgroundColor: theme.role.primary,
        borderRadius: 4,
        height: 24,
        width: 24,
      }}
    />
  );
}

const meta = {
  title: 'Feedback/LoadingIndicator',
  component: LoadingIndicator,
  parameters: {
    docs: {
      description: {
        component:
          'A spinner that says work of unknown length is under way. It draws the platform activity indicator, or an image or element of your own in its place. Choose it for a short wait with nothing to preview: a refresh, a button action, the first load of a small region. Choose ProgressBar when the work can report how far along it is, and Skeleton when you know the shape of the content that is coming. With a `testID`, the spinner and the image derive theirs from it: `<testID>-activity-indicator` and `<testID>-image`. Without one they have none.',
      },
      accessibility: [
        '- The spinner is the platform activity indicator, named by `accessibilityLabel`. The default name is the English word "Loading": pass a translated one, and say what is loading.',
        '- On the web the spinner has the `progressbar` role and no current value.',
        '- An `imgSource` image takes the same `accessibilityLabel`.',
        '- A `customElement` gets no name or role from the component. Give it its own.',
        '- The component only draws the indicator. Mark the region that is loading as busy yourself (`accessibilityState={{busy: true}}`, `aria-busy`), as the usage example does.',
      ].join('\n'),
    },
  },
  argTypes: {
    size: {
      control: 'radio',
      options: ['small', 'medium', 'large', 20, 30, 40, 50],
    },
  },
  decorators: [withThemeProvider],
} satisfies Meta<typeof LoadingIndicator>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * Render the indicator while the work runs and the result when it is done.
 * Name what is loading with `accessibilityLabel`.
 */
export const Usage: Story = {
  render: () => <InboxRefresh />,
};

/** The spinner on its own. Change a control to see it respond. */
export const Basic: Story = {
  args: {
    size: 'medium',
  },
};

/**
 * The named sizes, a size in points, and a `customElement` in place of the
 * spinner. Use a custom element when the product has its own loading mark.
 */
export const SizesAndContent: Story = {
  render: () => (
    <StoryCanvas>
      <StorySection label="Sizes">
        <StoryRow style={{alignItems: 'flex-end'}}>
          {(['small', 'medium', 'large', 64] as const).map((size) => (
            <StoryStack key={String(size)} style={{alignItems: 'center'}}>
              <LoadingIndicator size={size} />
              <StoryText>{String(size)}</StoryText>
            </StoryStack>
          ))}
        </StoryRow>
      </StorySection>
      <StorySection label="Custom element">
        <LoadingIndicator customElement={<ProductMark />} />
      </StorySection>
    </StoryCanvas>
  ),
};
