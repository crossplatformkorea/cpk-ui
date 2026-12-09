import React from 'react';
import {View} from 'react-native';
import type {Meta, StoryObj} from '@storybook/react';

import {withThemeProvider} from '../../../../.storybook/decorators';
import {
  StoryCanvas,
  StoryRow,
  StorySection,
} from '../../../../.storybook/story-ui';

import {Button} from '../Button/Button';
import {IconButton} from '../IconButton/IconButton';
import {Tooltip} from './Tooltip';
import DocumentToolbar from './Tooltip.example';

const meta = {
  title: 'Feedback/Tooltip',
  component: Tooltip,
  decorators: [withThemeProvider],
  parameters: {
    docs: {
      description: {
        component:
          'A short label for an element whose meaning is not spelled out, such as an icon button. It appears when the pointer rests on the element or the keyboard focuses it, and on a long press on touch screens; Escape hides it. Give the element itself an `accessibilityLabel`: the tooltip is extra help, not its name. It is drawn next to the element, so a parent that clips its children can cut it off. It holds a few words of text and cannot be pressed: put actions in a Menu, and longer help in the screen itself or in a BottomSheet.',
      },
      accessibility: [
        '- The bubble has the `tooltip` role.',
        '- On the web, the element inside that has keyboard focus points at the bubble with `aria-describedby` while it shows, so a screen reader reads the tooltip with that element. Shown by the pointer, the first element inside that can take keyboard focus points at it, or the wrapper when there is none: a disabled control, a hidden field and an element with `tabIndex={-1}` are passed over. When focus then moves to another element inside, the description moves with it. A description the element already has is kept, and so is one it sets while the tooltip shows: hiding the tooltip removes only the tooltip from the list. The bubble is extra help, not the name of the element: give the element inside its own `accessibilityLabel`.',
        '- On iOS and Android the bubble is hidden from screen readers, which read the label of the element inside.',
        '- On the web it shows when a mouse or pen rests on the element and as soon as the element inside takes keyboard focus. It hides when the pointer leaves, when focus leaves and on Escape.',
        '- On a touch screen, on iOS, Android or the web, it shows on a long press and hides `touchDuration` milliseconds after the touch ends. A press on the element inside still works.',
        '- The bubble takes no pointer events and never takes focus.',
        '- It appears and disappears without animation.',
      ].join('\n'),
    },
  },
  args: {
    text: 'Copy link',
    placement: 'top',
    children: null,
  },
  argTypes: {
    placement: {control: 'inline-radio', options: ['top', 'bottom']},
  },
} satisfies Meta<typeof Tooltip>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * Wrap the element and pass the words to show. The element inside keeps its
 * own `accessibilityLabel` and `onPress`.
 */
export const Usage: Story = {
  render: () => (
    <View style={{paddingHorizontal: 48, paddingVertical: 40}}>
      <DocumentToolbar />
    </View>
  ),
};

/** Hover, focus or long-press the button, then change a control. */
export const Playground: Story = {
  render: (args) => (
    <View style={{padding: 48}}>
      <Tooltip {...args}>
        <IconButton
          accessibilityLabel="Copy link"
          icon="Link"
          onPress={() => {}}
        />
      </Tooltip>
    </View>
  ),
};

/**
 * The tooltip above and below its element, and a longer text that wraps.
 * Choose the side that has room: the tooltip does not flip.
 */
export const Placements: Story = {
  render: () => (
    <StoryCanvas>
      <StorySection label="Hover, focus or long-press each button">
        {/* Room on every side: the story canvas clips what leaves it. */}
        <StoryRow style={{gap: 32, paddingHorizontal: 56, paddingVertical: 40}}>
          <Tooltip text="Above the element">
            <Button onPress={() => {}} text="top" />
          </Tooltip>
          <Tooltip placement="bottom" text="Below the element">
            <Button onPress={() => {}} text="bottom" />
          </Tooltip>
          <Tooltip text="A longer explanation wraps onto a second line when it has to">
            <IconButton
              accessibilityLabel="More information"
              icon="Info"
              onPress={() => {}}
            />
          </Tooltip>
        </StoryRow>
      </StorySection>
    </StoryCanvas>
  ),
};
