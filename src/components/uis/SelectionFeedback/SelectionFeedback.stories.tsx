import React, {useState} from 'react';
import {View} from 'react-native';
import type {Meta, StoryObj} from '@storybook/react';
import {withThemeProvider} from '../../../../.storybook/decorators';
import {useTheme} from '../../../providers/ThemeProvider';
import {CustomPressable} from '../CustomPressable/CustomPressable';
import {Icon} from '../Icon/Icon';
import {Typography} from '../Typography/Typography';
import {SelectionFeedback} from './SelectionFeedback';
import PlanPicker from './SelectionFeedback.example';

const meta = {
  title: 'Feedback/SelectionFeedback',
  component: SelectionFeedback,
  decorators: [withThemeProvider],
  parameters: {
    docs: {
      description: {
        component:
          'A view that confirms a new selection with a brief scale animation. Put it inside the pressable, around the mark that shows the choice, and pass the selected value in `selection`: when the value changes, the content grows by 12% and settles. The first render, an unchanged value and a change to `undefined` stay still, and a new change cancels an animation that is still running. Only the content moves, so the press target keeps its size. It follows the system reduced-motion setting. Use it for a choice the user makes by touch, such as an option in a group, a favorite or a reaction; it is a visual confirmation only and reports nothing by itself.',
      },
      accessibility: [
        '- The component is a view that passes its props through. It adds no role, name or state.',
        '- Put the role, the name and the checked or selected state on the pressable around it, as the usage example does with `radio` and `accessibilityState.checked`. The animation alone tells a screen reader user nothing.',
        '- Only the scale of the content changes, so the press target around it keeps its size and position.',
        '- When the system asks for reduced motion the content stays still. `reducedMotion` can turn the animation off as well, but `false` does not turn it back on.',
      ].join('\n'),
    },
  },
} satisfies Meta<typeof SelectionFeedback>;
export default meta;
type Story = StoryObj<typeof Choices>;

function Choices({
  reducedMotion,
  variant,
}: {
  reducedMotion?: boolean;
  variant?: 'pulse' | 'pop';
}): React.ReactElement {
  const {theme} = useTheme();
  const [selected, setSelected] = useState(0);
  return (
    <View style={{gap: 20, padding: 24}}>
      <Typography.Body2>
        Choose, then rapidly choose another option.
      </Typography.Body2>
      <View style={{flexDirection: 'row', gap: 12}}>
        {[0, 1, 2].map((value) => (
          <CustomPressable
            accessibilityRole="radio"
            accessibilityLabel={`Option ${value + 1}`}
            accessibilityState={{checked: selected === value}}
            aria-checked={selected === value}
            key={value}
            onPress={() => setSelected(value)}
            style={{padding: 8}}
          >
            <SelectionFeedback
              active={selected === value}
              selection={selected}
              reducedMotion={reducedMotion}
              variant={variant}
              style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor:
                  selected === value ? theme.role.primary : theme.role.underlay,
              }}
            >
              <Icon
                name={selected === value ? 'CheckBold' : 'Circle'}
                color={
                  selected === value ? theme.text.contrast : theme.text.basic
                }
                size={20}
              />
            </SelectionFeedback>
          </CustomPressable>
        ))}
      </View>
    </View>
  );
}
/**
 * Keep the selected value in state and pass it as `selection` to every item.
 * `active` limits the animation to the item that is selected now.
 */
export const Usage: Story = {render: () => <PlanPicker />};

/**
 * The default `pulse`. Choose an option, then quickly another: the first
 * animation is cancelled and the new choice plays.
 */
export const Interactive: Story = {render: () => <Choices />};

/**
 * With `reducedMotion` the selection changes without movement. The system
 * setting does the same.
 */
export const ReducedMotion: Story = {render: () => <Choices reducedMotion />};

/**
 * `variant="pop"` starts the content slightly smaller before it grows. Use
 * it when the mark appears with the selection, such as a check icon.
 */
export const Pop: Story = {render: () => <Choices variant="pop" />};
