import React, {useMemo, type ReactElement} from 'react';
import type {StyleProp, TextStyle, ViewStyle} from 'react-native';
import {View} from 'react-native';
import {styled} from 'kstyled';

import type {
  RadioButtonProps,
  RadioButtonStyles,
  RadioButtonSizeType,
} from './RadioButton';
import {RadioButton} from './RadioButton';
import {Typography} from '../Typography/Typography';

type Styles = {
  /**
   * The view around the options. They run in a row and wrap unless this says
   * otherwise.
   */
  container?: StyleProp<ViewStyle>;
  /** The title text. */
  title?: StyleProp<TextStyle>;
  /** The pressable of every option. */
  radio?: StyleProp<ViewStyle>;
  /**
   * The parts inside every option: `container`, `label`, `circleWrapper` and
   * `circle`.
   */
  radioStyles?: RadioButtonStyles;
};

export type RadioButtonType =
  'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info' | 'light';

export type RadioGroupProps<T> = {
  /**
   * Identifies the outer view in tests. The options are always `radio-0`,
   * `radio-1` and so on.
   */
  testID?: string;
  /**
   * Text above the options, drawn in the heading style. It also names the
   * group for assistive technology unless `accessibilityLabel` is set.
   */
  title?: string;
  /** The values to choose from. Each one becomes an option, in this order. */
  data: T[];
  /**
   * The item of `data` that is selected. It is compared with `===`, so pass
   * the same string, number or object reference that is in `data`.
   */
  selectedValue: T;
  /**
   * Called with the item the user pressed, including when it is already
   * selected. The component does not change `selectedValue` itself, so update
   * your state here.
   */
  selectValue?: (item: T) => void;
  /**
   * The theme color of the selected option: its ring, dot and label. `light`
   * uses the theme's primary color.
   */
  type?: RadioButtonType;
  /**
   * Diameter of each circle: `small` is 16, `medium` 20 and `large` 24. A
   * number is used as the diameter, and the labels are drawn at 0.7 times it.
   */
  size?: RadioButtonSizeType;
  /** Stops every option from being pressed and draws the circles disabled. */
  disabled?: boolean;
  /** Style of the outer view, which holds the title and the options. */
  style?: StyleProp<ViewStyle>;
  /** Styles for each part: `container`, `title`, `radio` and `radioStyles`. */
  styles?: Styles;
  /**
   * The text of each option, matched to `data` by position. An option without
   * one shows only its circle and has no name for assistive technology.
   */
  labels?: string[];
  /**
   * Further props for every option, such as `startElement`, `endElement` or
   * `selectionAnimation`. The group sets `testID`, `label`,
   * `accessibilityLabel`, `labelPosition`, `onPress`, `selected`, `style` and
   * `styles` itself and ignores them here.
   */
  radioType?: Omit<RadioButtonProps, 'type' | 'size' | 'disabled'>;
  /** The side of the circle each label is on. The default is `right`. */
  labelPosition?: 'left' | 'right';
  /**
   * Names the group for assistive technology. Without it the name is the
   * `title`. Pass it when the group has no title.
   */
  accessibilityLabel?: string;
};

const Container = styled.View`
  flex-direction: column;
  justify-content: center;
`;

const Content = styled.View`
  flex-direction: row;
  flex-wrap: wrap;
`;

function RadioGroupContainer<T>({
  testID,
  title,
  data,
  selectedValue,
  selectValue,
  style,
  styles,
  type,
  size = 'medium',
  disabled = false,
  labels,
  labelPosition,
  radioType,
  accessibilityLabel,
}: Omit<RadioGroupProps<T>, 'selected'>): ReactElement {
  // Memoize title spacer to avoid re-creating View
  const titleSpacer = useMemo(
    () => (title ? <View style={{height: 8}} /> : null),
    [title],
  );

  // Memoize radio buttons to prevent unnecessary re-renders
  const radioButtons = useMemo(
    () =>
      data.map((datum, i) => {
        const handlePress = () => !disabled && selectValue?.(datum);

        return (
          <RadioButton
            {...radioType}
            key={`radio-${i}`}
            testID={`radio-${i}`}
            // The name of an option is its own label, never one shared
            // through `radioType`.
            accessibilityLabel={undefined}
            label={labels?.[i] || ''}
            labelPosition={labelPosition}
            onPress={handlePress}
            selected={selectedValue === datum}
            style={styles?.radio}
            styles={styles?.radioStyles}
            type={type}
            size={size}
            disabled={disabled}
          />
        );
      }),
    [
      data,
      selectedValue,
      selectValue,
      labels,
      labelPosition,
      radioType,
      styles?.radio,
      styles?.radioStyles,
      type,
      size,
      disabled,
    ],
  );

  return (
    <Container style={style} testID={testID}>
      {title ? (
        <Typography.Heading3 style={styles?.title}>{title}</Typography.Heading3>
      ) : null}
      {titleSpacer}
      <Content
        accessibilityLabel={accessibilityLabel ?? title}
        accessibilityRole="radiogroup"
        style={styles?.container}
        testID="radio-group-content"
      >
        {radioButtons}
      </Content>
    </Container>
  );
}

// Export memoized component for better performance
export const RadioGroup = React.memo(
  RadioGroupContainer,
) as typeof RadioGroupContainer;

export {RadioButton};
export type {RadioButtonProps, RadioButtonSizeType, RadioButtonStyles};
