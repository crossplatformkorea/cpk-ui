import React, {useCallback, useMemo, useState, type ReactElement} from 'react';
import type {
  LayoutChangeEvent,
  LayoutRectangle,
  StyleProp,
  TextStyle,
  ViewStyle,
} from 'react-native';
import {Platform, Pressable, StyleSheet, View} from 'react-native';
import {css} from 'kstyled';

import {
  ColoredText,
  RadioButtonWrapper,
  RadioWrapper,
} from '../Styled/StyledComponents';

import type {RadioButtonType} from './RadioGroup';
import {SelectionFeedback} from '../SelectionFeedback/SelectionFeedback';
import {pressOnSpace} from '../../../utils/keyboard';
import {touchTargetSlop, TouchTargetOverhang} from '../../../utils/touchTarget';

export type RadioButtonSizeType = 'small' | 'medium' | 'large' | number;

/**
 * The circle with the 6 points on each side of it: the height of the row, and
 * its width when nothing is beside the circle.
 */
const paddedCircleSize = (size: RadioButtonSizeType): number =>
  (typeof size === 'number'
    ? size
    : size === 'small'
      ? 16
      : size === 'large'
        ? 24
        : 20) + 12;

export type RadioButtonStyles = {
  /**
   * The row inside the pressable that holds the start element, the circle,
   * the label and the end element.
   */
  container?: StyleProp<ViewStyle>;
  /** The label text. */
  label?: StyleProp<TextStyle>;
  /** The ring of the circle. */
  circleWrapper?: StyleProp<ViewStyle>;
  /** The dot inside the ring. It is visible only while selected. */
  circle?: StyleProp<ViewStyle>;
};

export type RadioButtonProps = {
  /**
   * Identifies the pressable in tests. The dot inside it has `circle-`
   * followed by this value.
   */
  testID?: string;
  /**
   * Called when the user presses the circle or its label. The component does
   * not change `selected` itself, so update your state here.
   */
  onPress?: () => void;
  /**
   * The text beside the circle; pressing it presses the radio button. It is
   * also the name assistive technology reads.
   */
  label?: string;
  /** The side of the circle the label is on. */
  labelPosition?: 'left' | 'right';
  /** Style of the pressable around the circle and the label. */
  style?: StyleProp<ViewStyle>;
  /**
   * Styles for each part: `container`, `label`, `circleWrapper` and
   * `circle`.
   */
  styles?: RadioButtonStyles;
  /**
   * The theme color of the ring, the dot and the label while selected.
   * `light` uses the theme's primary color.
   */
  type?: RadioButtonType;
  /**
   * Diameter of the circle: `small` is 16, `medium` 20 and `large` 24. A
   * number is used as the diameter, and the label is drawn at 0.7 times it.
   */
  size?: RadioButtonSizeType;
  /** Stops presses and draws the circle in the theme's disabled color. */
  disabled?: boolean;
  /**
   * Whether this is the chosen option. Keep the choice in state and set this
   * on the one radio button that matches it.
   */
  selected?: boolean;
  /** Confirm a newly selected mark; honours the native reduced-motion setting. */
  selectionAnimation?: boolean;
  /** An element after the circle and the label, inside the pressable. */
  endElement?: ReactElement;
  /** An element before the circle and the label, inside the pressable. */
  startElement?: ReactElement;
  /**
   * Names the radio button for assistive technology. Without it the name is
   * the `label`.
   */
  accessibilityLabel?: string;
};

export default function RadioButton({
  testID,
  style,
  styles,
  endElement,
  startElement,
  type = 'primary',
  size = 'medium',
  disabled = false,
  selected,
  selectionAnimation = true,
  onPress,
  label,
  labelPosition = 'right',
  accessibilityLabel,
}: RadioButtonProps): ReactElement {
  const [innerLayout, setInnerLayout] = useState<LayoutRectangle>();

  // Memoize layout handler
  const handleLayout = useCallback((e: LayoutChangeEvent) => {
    setInnerLayout(e.nativeEvent.layout);
  }, []);

  // Memoize container styles
  const containerStyles = useMemo(
    () => [
      css`
        padding-top: 6;
        padding-bottom: 6;
        padding-left: ${
          startElement || (label && labelPosition === 'left') ? 8 : 0
        };
        padding-right: ${
          endElement || (label && labelPosition === 'right') ? 8 : 0
        };

        flex-direction: row;
        align-items: center;
      `,
      styles?.container,
    ],
    [startElement, endElement, label, labelPosition, styles?.container],
  );

  // Memoize animated styles with margin and borderRadius
  const animatedStyles = useMemo(
    () => [
      styles?.circle,
      {
        margin: innerLayout ? 2 : 0,
        borderRadius: innerLayout ? innerLayout.width / 2 : 0,
        opacity: selected ? 1 : 0,
      },
    ],
    [innerLayout, styles?.circle, selected],
  );

  // The row is the circle with 6 points of padding above and below it. With
  // nothing beside the circle it is only as wide as the circle and its
  // margins.
  const touchTarget = useMemo(
    () => ({
      height: paddedCircleSize(size),
      width:
        label || startElement || endElement
          ? undefined
          : paddedCircleSize(size),
    }),
    [size, label, startElement, endElement],
  );

  return (
    <Pressable
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityRole="radio"
      accessibilityState={{checked: !!selected, disabled}}
      aria-checked={!!selected}
      aria-disabled={disabled}
      disabled={disabled}
      hitSlop={touchTargetSlop(touchTarget)}
      onPress={onPress}
      style={({pressed}) => [
        baseStyles.pressable,
        style,
        pressed && baseStyles.pressed,
      ]}
      testID={testID}
      // react-native-web presses a radio button on Enter only.
      {...pressOnSpace(Platform.OS === 'web', disabled ? undefined : onPress)}
    >
      <TouchTargetOverhang {...touchTarget} />
      <View style={containerStyles}>
        {startElement}
        {label && labelPosition === 'left' ? (
          <ColoredText
            $disabled={!!disabled}
            $selected={!!selected}
            $size={size}
            style={styles?.label}
            $type={type}
          >
            {label}
          </ColoredText>
        ) : null}
        <SelectionFeedback
          active={!!selected && !disabled}
          selection={selected ? 1 : 0}
          reducedMotion={selectionAnimation ? undefined : true}
          variant="pop"
        >
          <RadioButtonWrapper
            $disabled={disabled}
            $selected={!!selected}
            $size={size}
            style={styles?.circleWrapper}
            $type={type}
          >
            <RadioWrapper
              $disabled={!!disabled}
              onLayout={handleLayout}
              $selected={!!selected}
              style={animatedStyles}
              testID={`circle-${testID}`}
              $type={type}
            />
          </RadioButtonWrapper>
        </SelectionFeedback>
        {label && labelPosition === 'right' ? (
          <ColoredText
            $disabled={!!disabled}
            $selected={!!selected}
            $size={size}
            style={styles?.label}
            $type={type}
          >
            {label}
          </ColoredText>
        ) : null}
        {endElement}
      </View>
    </Pressable>
  );
}

const baseStyles = StyleSheet.create({
  pressable: {
    alignItems: 'center',
    flexDirection: 'row',
  },
  pressed: {
    opacity: 0.9,
  },
});

// Export memoized component for better performance
const MemoizedRadioButton = React.memo(RadioButton);
export {MemoizedRadioButton as RadioButton};
