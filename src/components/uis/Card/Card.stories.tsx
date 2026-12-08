import React from 'react';
import {action} from 'storybook/actions';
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

import {Card} from './Card';
import OrderCard from './Card.example';

const meta = {
  title: 'Display/Card',
  component: Card,
  decorators: [withThemeProvider],
  parameters: {
    docs: {
      description: {
        component:
          'A raised surface that groups the content of one subject: an order, a person, a setting with its explanation. It draws the fill, the corners, the padding and a shadow sized by `elevation`, and leaves the layout of its content to you. Pass `onPress` to make the whole card one button that opens the subject. For a line between sections of the same surface, use Hr.',
      },
      accessibility: [
        '- Without `onPress` and without an `accessibilityLabel` the card is a plain view with no role, and assistive technology reads its content in order.',
        '- Without `onPress` but with an `accessibilityLabel` the card has the `group` role and that name. What a screen reader does with it depends on the platform. On iOS the card is one element: VoiceOver reads the label in place of the content and does not reach controls inside. On Android TalkBack reads the label when it focuses the card, not the text inside, and still moves to a control inside. On the web the card is a named group: a screen reader says the label on entering it and then reads the content, which stays exposed. Word the label so that it stands for the content, and label a passive card only when it holds no controls.',
        '- With `onPress` the whole card is one `button`. Its name is the `accessibilityLabel`, or the text inside the card when there is none. Leaving the label out keeps the spoken name the same as the visible text.',
        '- A pressable card is one button from edge to edge, so keep other buttons out of it.',
        '- On the web a pressable card takes focus with Tab and is pressed with Enter or Space.',
        '- The card reports no state. It cannot be disabled: leave `onPress` out to make it passive.',
        '- The card sets no minimum size. Its height comes from its content and `padding`.',
        '- Press feedback is a brief fade to 80% opacity. Nothing moves.',
      ].join('\n'),
    },
  },
  args: {
    borderRadius: 8,
    elevation: 2,
    padding: 16,
  },
  argTypes: {
    elevation: {control: {min: 0, max: 12, type: 'range'}},
    borderRadius: {control: {min: 0, max: 24, type: 'range'}},
    padding: {control: {min: 0, max: 32, type: 'range'}},
  },
} satisfies Meta<typeof Card>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * A card that groups the facts of one order with the action on it. The
 * button inside takes the presses, so the card itself stays passive.
 */
export const Usage: Story = {
  render: () => (
    <View style={{maxWidth: 360}}>
      <OrderCard />
    </View>
  ),
};

/** Change a control to see the card respond. */
export const Playground: Story = {
  args: {
    children: <StoryText>Project activity is up to date.</StoryText>,
  },
};

/**
 * Three levels of `elevation`. Use `0` for a card that sits flat on a tinted
 * page, and a higher level for one that floats above other content.
 */
export const ElevationScale: Story = {
  render: () => (
    <StoryCanvas>
      <StorySection label="Elevation">
        <StoryRow style={{alignItems: 'stretch'}}>
          {[0, 2, 6].map((elevation) => (
            <Card elevation={elevation} key={elevation} style={{minWidth: 150}}>
              <StoryStack>
                <StoryText>Level {elevation}</StoryText>
                <StoryText>Surface hierarchy</StoryText>
              </StoryStack>
            </Card>
          ))}
        </StoryRow>
      </StorySection>
    </StoryCanvas>
  ),
};

/**
 * A passive card with an `accessibilityLabel`, for a summary that reads
 * better as one sentence than as its parts. On iOS and Android a screen
 * reader says the label in place of the lines inside, so the card holds no
 * controls. On the web the label names the group and the lines are read
 * after it.
 */
export const Labeled: Story = {
  render: () => (
    <Card accessibilityLabel="Storage: 42 of 100 gigabytes used">
      <StoryStack>
        <StoryText>Storage</StoryText>
        <StoryText>42 / 100 GB</StoryText>
      </StoryStack>
    </Card>
  ),
};

/**
 * A card with `onPress` is one button. Use it when the whole card opens its
 * subject and has no other control inside.
 */
export const Interactive: Story = {
  render: () => (
    // No accessibilityLabel: the name comes from the visible text, so voice
    // control users can say what they see.
    <Card onPress={action('onPress')}>
      <StoryStack>
        <StoryText>Release candidate</StoryText>
        <StoryText>Open details</StoryText>
      </StoryStack>
    </Card>
  ),
};
