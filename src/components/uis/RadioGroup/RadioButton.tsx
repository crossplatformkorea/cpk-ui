import React, {useCallback, useMemo, useState, type ReactElement} from 'react';
import type {
  LayoutChangeEvent,
  LayoutRectangle,
  StyleProp,
  TextStyle,
  ViewStyle,
} from 'react-native';
import {View} from 'react-native';
import {styled, css} from 'kstyled';

import {
  ColoredText,
  RadioButtonWrapper,
  RadioWrapper,
} from '../Styled/StyledComponents';

import type {RadioButtonType} from './RadioGroup';
import {SelectionFeedback} from '../SelectionFeedback/SelectionFeedback';

export type RadioButtonSizeType = 'small' | 'medium' | 'large' | number;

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

const Container = styled.TouchableOpacity`
  flex-direction: row;
  align-items: center;
`;

function RadioButtonContainer({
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

  return (
    <Container
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityRole="radio"
      accessibilityState={{checked: !!selected, disabled}}
      aria-checked={!!selected}
      aria-disabled={disabled}
      activeOpacity={0.9}
      disabled={disabled}
      onPress={onPress}
      style={style}
      testID={testID}
    >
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
    </Container>
  );
}

RadioButtonContainer.displayName = 'RadioButton';

// Export memoized component for better performance
export const RadioButton = React.memo(
  RadioButtonContainer,
) as typeof RadioButtonContainer;

export default RadioButton;
