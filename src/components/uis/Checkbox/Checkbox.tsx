import React, {useEffect, useMemo, useRef, type ReactElement} from 'react';
import type {StyleProp, TextStyle, ViewStyle} from 'react-native';
import {Animated, Platform, Pressable, StyleSheet, View} from 'react-native';
import {styled, css} from 'kstyled';

import {CheckboxWrapperOutlined} from '../Styled/StyledComponents';
import {Icon} from '../Icon/Icon';
import {Typography} from '../Typography/Typography';
import {useReduceMotion} from '../../../hooks/useReduceMotion';
import {useTheme} from '../../../providers/ThemeProvider';
import {moreReadableOn} from '../../../utils/contrast';
import {growFromContent} from '../../../utils/flex';
import {pressOnSpace} from '../../../utils/keyboard';
import {defaultPadding, paddingOf} from '../../../utils/padding';
import {touchTargetSlop, TouchTargetOverhang} from '../../../utils/touchTarget';

type Styles = {
  /**
   * The row inside the pressable that holds the box and the text. It has 6
   * points of padding above and below unless this style sets another, as
   * `padding`, `paddingVertical`, `paddingTop` or `paddingBottom`. The touch
   * target counts the padding set here.
   */
  container?: StyleProp<ViewStyle>;
  /**
   * The box. A `backgroundColor` here replaces the fill of a checked box, and
   * the check mark then takes whichever theme text color reads better on it.
   */
  checkbox?: StyleProp<ViewStyle>;
  /** The check mark inside the box. */
  check?: ViewStyle;
  /** The text beside the box. It applies only when `text` is a string. */
  text?: StyleProp<TextStyle>;
};

export type CheckboxColor =
  'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info';

export type CheckboxSizeType = 'small' | 'medium' | 'large' | number;

export interface CheckboxProps {
  /** Identifies the checkbox in tests. */
  testID?: string;
  /**
   * Called when the user presses the box or its text. The component does not
   * change `checked` itself, so flip your state here.
   */
  onPress?: () => void;
  /** Style of the pressable around the box and the text. */
  style?: StyleProp<ViewStyle>;
  /** Styles for each part: `container`, `checkbox`, `check` and `text`. */
  styles?: Styles;
  /** The theme color of the border and of the fill of a checked box. */
  color?: CheckboxColor;
  /**
   * Side of the box: `small` is 16, `medium` 20 and `large` 24. A number is
   * used as the side, and the text is drawn at 0.7 times that size.
   */
  size?: CheckboxSizeType;
  /**
   * Stops presses and draws the box in the theme's disabled color. A checked
   * box keeps its mark, and the text keeps its color.
   */
  disabled?: boolean;
  /** Whether the box is checked. Keep it in state and flip it in `onPress`. */
  checked?: boolean;
  /**
   * The text beside the box; pressing it presses the checkbox. A string also
   * names the checkbox for assistive technology. With an element, pass
   * `accessibilityLabel` as well.
   */
  text?: string | ReactElement;
  /** The side of the box the text is on. */
  direction?: 'left' | 'right';
  /**
   * Names the checkbox for assistive technology. Without it the name is the
   * `text` when that is a string.
   */
  accessibilityLabel?: string;
}

const StyledCheckboxOutlined = styled(CheckboxWrapperOutlined)`
  border-width: 1px;
  margin: 0 6px;

  justify-content: center;
  align-items: center;
`;

// Create animated version for checkbox that needs animation
const AnimatedView = Animated.createAnimatedComponent(View);
const AnimatedCheckbox = styled(AnimatedView)`
  margin: 0 6px;

  justify-content: center;
  align-items: center;
`;

const StyledCheck = styled(Icon)<{$checked?: boolean; $markColor: string}>`
  font-weight: bold;
  color: ${({$checked, $markColor}) => ($checked ? $markColor : 'transparent')};
`;

const ROW_PADDING = {top: 6, bottom: 6, left: 0, right: 0};

function CheckboxContainer({
  testID,
  style,
  styles,
  text,
  direction = 'right',
  color = 'primary',
  size = 'medium',
  disabled = false,
  checked = false,
  onPress,
  accessibilityLabel,
}: CheckboxProps): ReactElement {
  const checkboxSize =
    typeof size === 'number'
      ? size
      : size === 'small'
        ? 16
        : size === 'large'
          ? 24
          : 20;

  const textFontSize =
    typeof size === 'number'
      ? size * 0.7
      : size === 'small'
        ? 12
        : size === 'large'
          ? 16
          : 14;
  // Separate animated values for fade and scale
  const fadeAnim = useRef(new Animated.Value(checked ? 1 : 0)).current;
  const scaleAnim = useRef(new Animated.Value(checked ? 1 : 0.8)).current; // Start from 0.8, not 0
  const {theme} = useTheme();
  const reduceMotion = useReduceMotion();

  // Memoize animation config
  const animationConfig = useMemo(
    () => ({
      useNativeDriver: Platform.select({
        web: false,
        default: true,
      }),
    }),
    [],
  );

  useEffect(() => {
    const fade = checked ? 1 : 0;
    const scale = checked ? 1 : 0.8; // Scale to 0.8 when unchecked, not 0

    if (reduceMotion) {
      fadeAnim.setValue(fade);
      scaleAnim.setValue(scale);

      return;
    }

    Animated.parallel([
      Animated.spring(fadeAnim, {toValue: fade, ...animationConfig}),
      Animated.spring(scaleAnim, {toValue: scale, ...animationConfig}),
    ]).start();
  }, [fadeAnim, scaleAnim, checked, animationConfig, reduceMotion]);

  // Memoize container styles
  const containerStyles = useMemo(
    () => [
      css`
        flex-direction: ${direction === 'left' ? 'row-reverse' : 'row'};
        column-gap: 2px;
        align-items: center;
      `,
      growFromContent(styles?.container),
      defaultPadding(ROW_PADDING, styles?.container),
      styles?.container,
    ],
    [styles?.container, direction],
  );

  // The row is the box with the padding of the row around it: 6 points above
  // and below unless `styles.container` sets another. Without text it is
  // only as wide as the box, its 6 point margins and that padding. Reading
  // the style costs no extra render, which measuring the row would.
  const touchTarget = useMemo(() => {
    const padding = paddingOf(containerStyles);

    return {
      height: checkboxSize + padding.vertical,
      width: text ? undefined : checkboxSize + 12 + padding.horizontal,
    };
  }, [checkboxSize, containerStyles, text]);

  // Memoize checkbox size styles
  const checkboxSizeStyles = useMemo(
    () => ({
      width: checkboxSize,
      height: checkboxSize,
    }),
    [checkboxSize],
  );

  // The fill behind the check mark. The mark is drawn in the fill's text
  // color, so without this fill a checked box looks empty.
  const fillColor = disabled ? theme.bg.disabled : theme.button[color].bg;

  // On the palette fill the mark is that fill's text color. A caller who
  // replaces the fill through styles.checkbox gets whichever text color reads
  // better on theirs; a disabled box keeps the page color, as before.
  const customFill = StyleSheet.flatten(styles?.checkbox)?.backgroundColor;
  const markColor = disabled
    ? theme.bg.basic
    : typeof customFill === 'string'
      ? moreReadableOn(customFill, theme.text.basic, theme.text.contrast)
      : theme.button[color].text;

  // Memoize animated styles
  const animatedStyles = useMemo(
    () => [
      checkboxSizeStyles,
      {backgroundColor: fillColor},
      styles?.checkbox,
      {
        opacity: fadeAnim,
        transform: [{scale: scaleAnim}],
      },
    ],
    [checkboxSizeStyles, fillColor, styles?.checkbox, fadeAnim, scaleAnim],
  );

  // Memoize text styles
  const textStyles = useMemo(
    () => [
      css`
        flex-shrink: 1;
        font-size: ${textFontSize}px;
      `,
      styles?.text,
    ],
    [textFontSize, styles?.text],
  );

  // Render text element
  const TextElement = useMemo(() => {
    if (!text) return null;

    if (typeof text === 'string') {
      return <Typography.Body2 style={textStyles}>{text}</Typography.Body2>;
    }

    return text;
  }, [text, textStyles]);

  return (
    <Pressable
      accessibilityLabel={
        accessibilityLabel ?? (typeof text === 'string' ? text : undefined)
      }
      accessibilityRole="checkbox"
      accessibilityState={{checked, disabled}}
      aria-checked={checked}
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
      // react-native-web presses a checkbox on Enter only.
      {...pressOnSpace(Platform.OS === 'web', disabled ? undefined : onPress)}
    >
      <TouchTargetOverhang {...touchTarget} />
      <View style={containerStyles}>
        <StyledCheckboxOutlined
          $checked={checked}
          $disabled={disabled}
          style={[checkboxSizeStyles, styles?.checkbox]}
          testID="cpk-ui-checkbox"
          $type={color}
        >
          <AnimatedCheckbox style={animatedStyles}>
            <StyledCheck
              $checked={checked}
              $markColor={markColor}
              name="Check"
              size={checkboxSize * 0.7}
              style={styles?.check}
            />
          </AnimatedCheckbox>
        </StyledCheckboxOutlined>
        {TextElement}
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

CheckboxContainer.displayName = 'Checkbox';

// Export memoized component for better performance
export const Checkbox = React.memo(
  CheckboxContainer,
) as typeof CheckboxContainer;

export default Checkbox;
