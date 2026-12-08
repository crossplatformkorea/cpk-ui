import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';
import type {StyleProp, ViewStyle} from 'react-native';
import {Animated, TouchableOpacity, View} from 'react-native';
import {styled} from 'kstyled';
import {useTheme} from '../../../providers/ThemeProvider';

// Metro cache workaround: Using explicit pattern until cache is cleared
const AnimatedView = Animated.createAnimatedComponent(View);

type Styles = {
  /**
   * The track. It replaces the geometry `size` gives rather than adding to
   * it, so include `width`, `height`, `borderRadius` and `padding`. The
   * distance the thumb travels is worked out from its `width` and `padding`.
   */
  container?: ViewStyle;
  /** The view around `onElement`. */
  onElementContainer?: StyleProp<ViewStyle>;
  /** The view around `offElement`. */
  offElementContainer?: StyleProp<ViewStyle>;
  /**
   * The thumb. It replaces the geometry `size` gives rather than adding to
   * it, so include `width`, `height` and `borderRadius`.
   */
  circle?: ViewStyle;
  /** Extra style for the thumb, applied on top of `circle`. */
  button?: StyleProp<ViewStyle>;
  /** Color of the thumb while off. Defaults to the theme's text color. */
  circleColorOff?: string;
  /** Color of the thumb while on. Defaults to the theme's contrast text color. */
  circleColorOn?: string;
  /** Color of the track while on. Defaults to the theme's primary color. */
  backgroundColorOn?: string;
  /** Color of the track while off. Defaults to the theme's disabled background. */
  backgroundColorOff?: string;
};

export type SwitchToggleSizeType = 'small' | 'medium' | 'large' | number;

export type SwitchToggleProps = {
  /** Identifies the pressable in tests. */
  testID?: string;
  /**
   * Size of the track: `small` is 40 by 24, `medium` 56 by 30 and `large` 80
   * by 40. A number is used as the height, and the width is 1.87 times it.
   */
  size?: SwitchToggleSizeType;
  /** Whether the switch is on. Keep it in state and flip it in `onPress`. */
  isOn: boolean;
  /** Style of the pressable around the track. */
  style?: StyleProp<ViewStyle>;
  /**
   * Styles and colors for each part: `container`, `onElementContainer`,
   * `offElementContainer`, `circle`, `button`, `circleColorOff`,
   * `circleColorOn`, `backgroundColorOn` and `backgroundColorOff`.
   */
  styles?: Styles;
  /**
   * How long the thumb takes to slide and the colors to change, in
   * milliseconds.
   */
  duration?: number;
  /**
   * Content inside the track while the switch is on, such as an icon. It
   * takes its place in the row before the thumb, so give
   * `styles.onElementContainer` an absolute position to leave the thumb where
   * it is.
   */
  onElement?: ReactNode;
  /**
   * Content inside the track while the switch is off. It is laid out like
   * `onElement`, inside `styles.offElementContainer`.
   */
  offElement?: ReactNode;
  /**
   * Called when the user presses the switch. The component does not change
   * `isOn` itself, so flip your state here.
   */
  onPress?: () => void;
  /**
   * Names the switch for assistive technology. The switch has no text of its
   * own, so pass the words of the label beside it.
   */
  accessibilityLabel?: string;
};

// Using AnimatedView created above - functionally identical to styled(Animated.View)
const AnimatedContainer = styled(AnimatedView)`
  flex-direction: row;
  align-items: center;
`;

const smallContainer: ViewStyle = {
  width: 40,
  height: 24,
  borderRadius: 25,
  padding: 5,
};

const smallCircle: ViewStyle = {
  width: 16,
  height: 16,
  borderRadius: 8,
};

const mediumContainer: ViewStyle = {
  width: 56,
  height: 30,
  borderRadius: 25,
  padding: 5,
};

const mediumCircle: ViewStyle = {
  width: 20,
  height: 20,
  borderRadius: 10,
};

const largeContainer: ViewStyle = {
  width: 80,
  height: 40,
  borderRadius: 25,
  padding: 5,
};

const largeCircle: ViewStyle = {
  width: 32,
  height: 32,
  borderRadius: 16,
};

function SwitchToggleContainer({
  testID,
  isOn,
  style,
  styles,
  duration = 300,
  onElement,
  size = 'medium',
  offElement,
  onPress,
  accessibilityLabel,
}: SwitchToggleProps): ReactElement {
  const {theme} = useTheme();

  // Memoize size-based configurations
  const sizeConfig = useMemo(() => {
    if (typeof size === 'number') {
      const containerConfig: ViewStyle = {
        width: size * 1.87,
        height: size,
        borderRadius: size / 2,
        padding: size * 0.17,
      };
      const circleConfig: ViewStyle = {
        width: size * 0.67,
        height: size * 0.67,
        borderRadius: size / 3,
      };
      return {containerConfig, circleConfig};
    }

    const containerConfig =
      size === 'large'
        ? largeContainer
        : size === 'small'
          ? smallContainer
          : mediumContainer;

    const circleConfig =
      size === 'large'
        ? largeCircle
        : size === 'small'
          ? smallCircle
          : mediumCircle;

    return {containerConfig, circleConfig};
  }, [size]);

  // Memoize styles with defaults
  const switchStyles = useMemo(() => {
    const {
      backgroundColorOn = theme.role.primary,
      backgroundColorOff = theme.bg.disabled,
      circleColorOn = theme.text.contrast,
      circleColorOff = theme.text.basic,
      container = sizeConfig.containerConfig,
      circle = sizeConfig.circleConfig,
      button,
      onElementContainer,
      offElementContainer,
    } = styles ?? {};

    return {
      backgroundColorOn,
      backgroundColorOff,
      circleColorOn,
      circleColorOff,
      container,
      circle,
      button,
      onElementContainer,
      offElementContainer,
    };
  }, [styles, theme, sizeConfig]);

  // Memoize padding calculations
  const padding = useMemo(() => {
    const paddingLeft =
      (switchStyles.container.padding as number) ||
      (switchStyles.container.paddingLeft as number) ||
      0;
    const paddingRight =
      (switchStyles.container.padding as number) ||
      (switchStyles.container.paddingRight as number) ||
      0;
    return {paddingLeft, paddingRight};
  }, [switchStyles.container]);

  // Memoize position calculations
  const positions = useMemo(() => {
    const circlePosXStart = 0;
    const circlePosXEnd =
      ((switchStyles.container.width ?? mediumContainer.width) as number) -
      ((switchStyles.circle.width ?? mediumCircle.width) as number) -
      (padding.paddingRight + padding.paddingLeft);

    return {circlePosXStart, circlePosXEnd};
  }, [
    switchStyles.container.width,
    switchStyles.circle.width,
    padding,
    mediumContainer,
    smallContainer,
    largeContainer,
  ]);

  const [animXValue] = useState(new Animated.Value(isOn ? 1 : 0));

  // Memoize animation function
  const runAnimation = useCallback(() => {
    const option = {
      fromValue: isOn ? 0 : 1,
      toValue: isOn ? 1 : 0,
      duration,
      useNativeDriver: false,
    };

    Animated.timing(animXValue, option).start();
  }, [animXValue, isOn, duration]);

  useEffect(() => {
    runAnimation();
  }, [runAnimation]);

  // Memoize animated components
  const CircleButton = useMemo(
    () => (
      <Animated.View
        style={[
          switchStyles.circle,
          {
            backgroundColor: animXValue.interpolate({
              inputRange: [0.5, 1],
              outputRange: [
                switchStyles.circleColorOff as string,
                switchStyles.circleColorOn as string,
              ],
            }),
          },
          {
            transform: [
              {
                translateX: animXValue.interpolate({
                  inputRange: [0, 1],
                  outputRange: [
                    positions.circlePosXStart,
                    positions.circlePosXEnd,
                  ],
                }),
              },
            ],
          },
          switchStyles.button,
        ]}
      />
    ),
    [switchStyles, animXValue, positions],
  );

  const OnElement = useMemo(
    () => (
      <Animated.View
        style={[{opacity: animXValue}, switchStyles.onElementContainer]}
      >
        {onElement}
      </Animated.View>
    ),
    [animXValue, switchStyles.onElementContainer, onElement],
  );

  const OffElement = useMemo(
    () => (
      <Animated.View
        style={[
          {
            opacity: animXValue.interpolate({
              inputRange: [0, 1],
              outputRange: [1, 0],
            }),
          },
          switchStyles.offElementContainer,
        ]}
      >
        {offElement}
      </Animated.View>
    ),
    [animXValue, switchStyles.offElementContainer, offElement],
  );

  // Memoize container styles
  const containerStyles = useMemo(
    () => [
      switchStyles.container,
      {
        paddingLeft: padding.paddingLeft,
        paddingRight: padding.paddingRight,
      },
      {
        backgroundColor: animXValue.interpolate({
          inputRange: [0, 1],
          outputRange: [
            switchStyles.backgroundColorOff as string,
            switchStyles.backgroundColorOn as string,
          ],
        }),
      },
    ],
    [switchStyles, padding, animXValue],
  );

  return (
    <TouchableOpacity
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="switch"
      accessibilityState={{checked: isOn}}
      aria-checked={isOn}
      activeOpacity={0.8}
      onPress={onPress}
      style={style}
      testID={testID}
    >
      <AnimatedContainer style={containerStyles}>
        {isOn ? OnElement : OffElement}
        {CircleButton}
      </AnimatedContainer>
    </TouchableOpacity>
  );
}

SwitchToggleContainer.displayName = 'SwitchToggle';

// Export memoized component for better performance
export const SwitchToggle = React.memo(
  SwitchToggleContainer,
) as typeof SwitchToggleContainer;

export default SwitchToggle;
