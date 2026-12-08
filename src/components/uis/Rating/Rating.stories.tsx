import React, {useState} from 'react';
import {action} from 'storybook/actions';
import type {Meta, StoryObj} from '@storybook/react';

import {withThemeProvider} from '../../../../.storybook/decorators';
import {
  StoryCanvas,
  StoryRow,
  StorySection,
  StoryStack,
  StoryText,
} from '../../../../.storybook/story-ui';

import {Rating} from './Rating';
import OrderReview from './Rating.example';

function InteractiveRating() {
  const [score, setScore] = useState(3.5);

  return (
    <StoryStack>
      <Rating initialRating={score} onRatingUpdate={setScore} size="large" />
      <StoryText>{score.toFixed(1)} out of 5</StoryText>
    </StoryStack>
  );
}

const meta = {
  title: 'Inputs/Rating',
  component: Rating,
  decorators: [withThemeProvider],
  parameters: {
    docs: {
      description: {
        component:
          'Five stars the user presses to give a score up to 5, in half or whole steps. The component keeps the score itself: `initialRating` sets the first value and `onRatingUpdate` reports every change, so copy the score to your state there. With `disabled` it is dimmed and cannot be changed. For a number on a wider or continuous range, use Slider.',
      },
      accessibility: [
        '- Each step is a pressable with the `button` role, named "Rate 3.5 out of 5" with its own score. With half ratings there are ten of them, two per star; otherwise five.',
        '- The names are English unless `labels` replaces them: `labels.step` names a step and `labels.value` words the current score.',
        '- Pass `accessibilityLabel` to say what is being rated. On the web the rating is a group named by it and the current score, such as "Order rating, 4 out of 5". On native the outer view carries the label, and the score as its accessibility value, but it is not an accessibility element of its own: a screen reader moves through the steps.',
        '- The step that equals the current score is reported as selected, and as pressed on the web. Every step reports whether it is disabled, and a disabled rating is dimmed.',
        '- On the web every enabled step is a tab stop, and Enter or Space presses it.',
        '- A step is as tall as the icon and, with half ratings, half as wide: 12 by 24 points at the `medium` size. In a row, a step under 44 points tall takes presses on a 44 point tall area. Its width is not extended, because the next step begins there. In a column, a whole step is extended sideways and a half step is not extended. The extension reaches into the space around the rating, also where a parent view wraps it tightly. A parent that clips its overflow cuts that part off.',
        '- Nothing is animated.',
      ].join('\n'),
    },
  },
  args: {
    allowHalfRating: true,
    initialRating: 3.5,
    onRatingUpdate: action('onRatingUpdate'),
    size: 'medium',
  },
  argTypes: {
    direction: {control: 'radio', options: ['horizontal', 'vertical']},
    iconType: {control: 'radio', options: ['star', 'dooboo']},
    size: {
      control: 'radio',
      options: ['small', 'medium', 'large', 40],
    },
  },
} satisfies Meta<typeof Rating>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * A review form. `onRatingUpdate` copies the score into your state, which the
 * line below the stars reads.
 */
export const Usage: Story = {
  render: () => <OrderReview />,
};

/**
 * Change a control to see the stars respond. `initialRating` only sets the
 * first score, so changing it after the story has rendered has no effect.
 */
export const Playground: Story = {};

/**
 * Press a star, or half of one, to change the score. The text below reads the
 * value that `onRatingUpdate` reported.
 */
export const Interactive: Story = {
  render: () => <InteractiveRating />,
};

/**
 * The preset sizes and a numeric one, then whole steps only, the alternative
 * icon and a disabled rating, which is dimmed and accepts no presses.
 */
export const Variants: Story = {
  render: () => (
    <StoryCanvas>
      <StorySection label="Sizes">
        <StoryStack>
          <Rating initialRating={2.5} size="small" />
          <Rating initialRating={3} size="medium" />
          <Rating initialRating={4.5} size="large" />
          <Rating initialRating={4} size={40} />
        </StoryStack>
      </StorySection>
      <StorySection label="Modes">
        <StoryRow style={{alignItems: 'flex-start'}}>
          <Rating allowHalfRating={false} initialRating={3} />
          <Rating iconType="dooboo" initialRating={2.5} />
          <Rating disabled initialRating={4} />
        </StoryRow>
      </StorySection>
    </StoryCanvas>
  ),
};
