import React, {useState} from 'react';
import {View} from 'react-native';
import type {Meta, StoryObj} from '@storybook/react';
import {withThemeProvider} from '../../../../.storybook/decorators';
import {RadioButton} from './RadioButton';
import PlanOptions from './RadioButton.example';

const meta = {
  title: 'Inputs/RadioButton',
  component: RadioButton,
  decorators: [withThemeProvider],
  parameters: {
    docs: {
      description: {
        component:
          'One option of a single-choice set: a circle with a label. RadioGroup builds a whole set from a list of values and is the shorter way to get one. Use RadioButton on its own when each option needs its own layout, such as a line of detail below it. Keep the choice in state and set `selected` on the option that matches it. A newly selected circle confirms with a brief pop.',
      },
      accessibility: [
        '- The pressable has the `radio` role. Its name is the `accessibilityLabel`, or the `label`; a radio button with neither has no name.',
        '- It reports whether it is checked and whether it is disabled. A disabled radio button does not respond to presses.',
        '- Radio buttons placed side by side are not a group to assistive technology. Wrap them in a view with `accessibilityRole="radiogroup"` and an `accessibilityLabel` that says what is being chosen.',
        '- On the web an enabled radio button is a tab stop, and the Enter and Space keys press it. The arrow keys do not move between radio buttons.',
        '- The circle and the label are one press target. The row is about 34 points tall at the `medium` size, and it takes presses above and below itself so that the target is 44 points tall. A radio button without a label takes them to 44 points wide as well: with nothing beside the circle the width is known, and with a `startElement` or an `endElement` it is measured. The height is worked out from the circle and the padding of `styles.container`.',
        '- That target reaches into the space around the radio button, also where a parent view wraps it tightly. A parent that clips its overflow cuts that part off.',
        '- The pop plays only on the radio button that becomes selected, not on the first render and not on the one that loses the selection. It does not play when the system asks for reduced motion, when `selectionAnimation` is `false`, or when the radio button is disabled.',
      ].join('\n'),
    },
  },
  argTypes: {
    type: {
      control: 'select',
      options: [
        'primary',
        'secondary',
        'success',
        'danger',
        'warning',
        'info',
        'light',
      ],
    },
    size: {
      control: 'radio',
      options: ['small', 'medium', 'large', 16, 20, 24, 32],
    },
    labelPosition: {
      control: 'radio',
      options: ['left', 'right'],
    },
  },
} satisfies Meta<typeof RadioButton>;
export default meta;
type Story = StoryObj<typeof RadioButton>;
function Choices(): React.ReactElement {
  const [selected, setSelected] = useState(0);
  return (
    <View style={{gap: 20, padding: 24}}>
      {[0, 1, 2].map((value) => (
        <RadioButton
          key={value}
          label={`Option ${value + 1}`}
          selected={value === selected}
          onPress={() => setSelected(value)}
        />
      ))}
    </View>
  );
}

/**
 * A choice between two plans, each with a line of detail under its label. The
 * surrounding view carries the `radiogroup` role and the name of the choice.
 */
export const Usage: Story = {render: () => <PlanOptions />};

/**
 * Change a control to see the radio button respond. Turn `selected` on to see
 * the pop that confirms a new selection.
 */
export const Playground: Story = {
  args: {
    label: 'Standard delivery',
    selected: true,
    type: 'primary',
    size: 'medium',
    labelPosition: 'right',
    disabled: false,
    selectionAnimation: true,
  },
};

/**
 * Press another option to see the pop that confirms the new selection. The
 * option that loses the selection does not move.
 */
export const SelectionMotion: Story = {render: () => <Choices />};

/**
 * A selected option that cannot be changed. Its circle takes the disabled
 * color and presses do nothing.
 */
export const Disabled: Story = {
  args: {selected: true, disabled: true, label: 'Unavailable option'},
};

/**
 * With `selectionAnimation={false}` the selection appears without the pop,
 * for a screen that already animates the change some other way.
 */
export const Instant: Story = {
  args: {selected: true, selectionAnimation: false, label: 'Instant selection'},
};
