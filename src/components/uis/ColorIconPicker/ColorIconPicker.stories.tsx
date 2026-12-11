import React, {useState} from 'react';
import {View} from 'react-native';
import type {Meta, StoryObj} from '@storybook/react';

import {withThemeProvider} from '../../../../.storybook/decorators';
import {
  StoryCanvas,
  StorySection,
  StoryText,
} from '../../../../.storybook/story-ui';
import {Button} from '../Button/Button';
import {Icon} from '../Icon/Icon';

import {
  ColorIconPicker,
  type ColorIconPickerColor,
  type ColorIconPickerIcon,
  type ColorIconPickerProps,
  type ColorIconPickerValue,
} from './ColorIconPicker';
import CategoryIdentity from './ColorIconPicker.example';

const colors: ColorIconPickerColor[] = [
  {value: 'red', color: '#D93B3B', accessibilityLabel: 'Red'},
  {value: 'orange', color: '#E8833A', accessibilityLabel: 'Orange'},
  {value: 'yellow', color: '#F4CC3E', accessibilityLabel: 'Yellow'},
  {value: 'green', color: '#128845', accessibilityLabel: 'Green'},
  {value: 'teal', color: '#0A7B62', accessibilityLabel: 'Teal'},
  {value: 'blue', color: '#2C73DD', accessibilityLabel: 'Blue'},
  {value: 'purple', color: '#9B4DE8', accessibilityLabel: 'Purple'},
  {value: 'slate', color: '#475569', accessibilityLabel: 'Slate'},
];

const icons: ColorIconPickerIcon[] = [
  {value: 'Coffee', label: 'Cafe', group: 'Spending'},
  {value: 'ShoppingCart', label: 'Groceries', group: 'Spending'},
  {value: 'Bus', label: 'Transport', group: 'Spending'},
  {value: 'House', label: 'Rent', group: 'Spending'},
  {value: 'Wrench', label: 'Maintenance fee', group: 'Spending'},
  {value: 'FirstAid', label: 'Health', group: 'Spending'},
  {value: 'GraduationCap', label: 'Education', group: 'Spending'},
  {value: 'FilmSlate', label: 'Entertainment', group: 'Spending'},
  {value: 'Wallet', label: 'Salary', group: 'Income'},
  {value: 'Gift', label: 'Gift', group: 'Income'},
  {value: 'ChartLineUp', label: 'Investment', group: 'Income'},
  {value: 'PiggyBank', label: 'Savings', group: 'Income'},
];

const meta = {
  title: 'Inputs/ColorIconPicker',
  component: ColorIconPicker,
  decorators: [withThemeProvider],
  parameters: {
    docs: {
      description: {
        component:
          'A row of color swatches and a grid of icons, for giving something an identity: a category, a tag, a folder. Keep `value`, the chosen color and icon, in state and update it in `onValueChange`. In place, the default, every press reports the new value at once, so a preview beside it stays live. With `presentation="modal"` it opens in a sheet where the presses change a draft, which Apply reports and Cancel drops. Leave `colors` or `icons` out for a picker of the other only. Every cell is mounted: pass the set your app offers, not every icon there is.',
      },
      accessibility: [
        '- The swatches and the icons are two `radiogroup`s, named by `colorsLabel` and `iconsLabel`. Each swatch and each cell is a `radio`: a swatch is named by its `accessibilityLabel`, a cell by its `label`, and the chosen one is checked.',
        '- A color alone tells nothing to someone who cannot tell it apart, so every swatch needs its name, and the chosen swatch carries a check as well.',
        '- On the web every swatch and cell is a tab stop, and Enter or Space chooses it.',
        '- A swatch has a 44 point target around its 28 point circle. A cell is at least 74 by 76 points.',
        '- A label of one word shrinks to stay whole on one line; a longer one takes two lines. Labels stop growing at 125% of the system text size, because the cell does not grow.',
        '- The chosen icon sits on a circle of the chosen color and takes black or white, whichever reads better on it, so it stays legible on any color and in both themes.',
        '- The chosen cell pulses once. With reduced motion it stays still.',
        '- In a sheet the dialog is named by `title`, and Escape, the back button and a press outside it cancel.',
        '- The default texts are English. Pass `searchPlaceholder`, `emptyText`, `colorsLabel`, `iconsLabel`, `applyText` and `cancelText` in the language of the application.',
      ].join('\n'),
    },
  },
  args: {
    colors,
    icons,
    value: {color: 'blue', icon: 'Coffee'},
    searchable: true,
    disabled: false,
  },
} satisfies Meta<typeof ColorIconPicker>;

export default meta;

type Story = StoryObj<typeof meta>;

function StatefulPicker(props: Partial<ColorIconPickerProps>) {
  const [value, setValue] = useState<ColorIconPickerValue>(
    props.value ?? {color: 'blue', icon: 'Coffee'},
  );

  return (
    <View style={{maxWidth: 420}}>
      <ColorIconPicker
        colors={colors}
        icons={icons}
        {...props}
        onValueChange={setValue}
        value={value}
      />
    </View>
  );
}

/**
 * The picker in place. The chosen color and icon live in your state: pass
 * them back in `onValueChange`.
 */
export const Usage: Story = {
  render: () => (
    <View style={{maxWidth: 420}}>
      <CategoryIdentity />
    </View>
  ),
};

/** Change a control to see the picker respond. */
export const Playground: Story = {
  render: (args) => (
    <StatefulPicker disabled={args.disabled} searchable={args.searchable} />
  ),
};

/**
 * In place every press reports at once, so what is beside the picker follows
 * it: here a preview of the identity being edited.
 */
export const LiveEditing: Story = {
  render: () => {
    const [value, setValue] = useState<ColorIconPickerValue>({
      color: 'teal',
      icon: 'Wallet',
    });
    const color = colors.find((item) => item.value === value.color)?.color;
    const icon = icons.find((item) => item.value === value.icon);

    return (
      <StoryCanvas>
        <StorySection label="Preview">
          <View
            style={{alignItems: 'center', columnGap: 12, flexDirection: 'row'}}
          >
            <Icon color={color} name="Circle" size={12} />
            <StoryText>
              {icon?.label ?? 'No icon'} in {value.color ?? 'no color'}
            </StoryText>
          </View>
        </StorySection>
        <StorySection label="Identity">
          <View style={{maxWidth: 420}}>
            <ColorIconPicker
              colors={colors}
              icons={icons}
              onValueChange={setValue}
              searchable
              value={value}
            />
          </View>
        </StorySection>
      </StoryCanvas>
    );
  },
};

/**
 * `presentation="modal"`: the picker in a sheet. The presses change a draft.
 * Apply reports it once and closes; Cancel, Escape and a press outside the
 * sheet drop it.
 */
export const Modal: Story = {
  render: () => {
    const [visible, setVisible] = useState(false);
    const [value, setValue] = useState<ColorIconPickerValue>({
      color: 'purple',
      icon: 'Gift',
    });

    return (
      <StoryCanvas>
        <StorySection label="Apply or cancel">
          <View style={{alignItems: 'flex-start', rowGap: 12}}>
            <StoryText>
              Applied: {value.icon ?? 'no icon'} in {value.color ?? 'no color'}
            </StoryText>
            <Button onPress={() => setVisible(true)} text="Choose an icon" />
          </View>
          <ColorIconPicker
            colors={colors}
            icons={icons}
            onDismiss={() => setVisible(false)}
            onValueChange={setValue}
            presentation="modal"
            searchable
            title="Category icon"
            value={value}
            visible={visible}
          />
        </StorySection>
      </StoryCanvas>
    );
  },
};

/**
 * Leave `icons` out for a row of swatches, or `colors` out for a grid of
 * icons. Icons without a `group` are listed without a heading.
 */
export const OnePart: Story = {
  render: () => (
    <StoryCanvas>
      <StorySection label="Colors only">
        <StatefulPicker icons={undefined} />
      </StorySection>
      <StorySection label="Icons only, without groups">
        <StatefulPicker
          colors={undefined}
          icons={icons.slice(0, 6).map(({value, label}) => ({value, label}))}
        />
      </StorySection>
    </StoryCanvas>
  ),
};

/** A picker that cannot be changed for now is dimmed and takes no press. */
export const Disabled: Story = {
  render: () => (
    <StoryCanvas>
      <StorySection label="Disabled">
        <StatefulPicker disabled />
      </StorySection>
    </StoryCanvas>
  ),
};
