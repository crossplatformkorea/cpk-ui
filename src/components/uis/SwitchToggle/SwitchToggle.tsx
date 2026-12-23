import React, {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';
import type {StyleProp, ViewStyle} from 'react-native';
import {Animated, Platform, Pressable, View} from 'react-native';
import {styled} from 'kstyled';
import {useReduceMotion} from '../../../hooks/useReduceMotion';
import {useTheme} from '../../../providers/ThemeProvider';
import {paddingInline} from '../../../utils/direction';
import {useLayoutDirection} from '../../../hooks/useLayoutDirection';
import {pressOnSpace} from '../../../utils/keyboard';
import {touchTargetSlop, TouchTargetOverhang} from '../../../utils/touchTarget';
import {DISABLED_OPACITY} from '../../../utils/disabled';

// Metro cache workaround: Using explicit pattern until cache is cleared
const AnimatedView = Animated.createAnimatedComponent(View);

type Styles = {
  /**
   * The track. It replaces the geometry `size` gives rather than adding to
   * it, so include `width`, `height`, `borderRadius` and `padding`. The
   * distance the thumb travels is worked out from its `width` and `padding`.
   */
  container?: ViewStyle;
  /**
   * The view around `onElement`. It covers the track and holds the element
   * at the start, centered vertically.
   */
  onElementContainer?: StyleProp<ViewStyle>;
  /**
   * The view around `offElement`. It covers the track and holds the element
   * at the end, centered vertically.
   */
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
   * A track under 44 points takes presses on a 44 point area around it.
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
   * milliseconds. When the system asks for reduced motion they change at
   * once.
   */
  duration?: number;
  /**
   * Content inside the track while the switch is on, such as an icon. It is
   * laid over the track at the start, the side the thumb has left, and takes
   * no space from the thumb. Move it with `styles.onElementContainer`.
   */
  onElement?: ReactNode;
  /**
   * Content inside the track while the switch is off. It is laid over the
   * track at the end. Move it with `styles.offElementContainer`.
   */
  offElement?: ReactNode;
  /**
   * Called when the user presses the switch. The component does not change
   * `isOn` itself, so flip your state here.
   */
  onPress?: () => void;
  /**
   * Dims the switch and stops it from being pressed. Assistive technology
   * reads it as disabled.
   */
  disabled?: boolean;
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

// The elements cover the track instead of sitting in its row, so the thumb
// keeps the whole travel whatever their width.
const elementContainer: ViewStyle = {
  position: 'absolute',
  top: 0,
  bottom: 0,
  left: 0,
  right: 0,
  justifyContent: 'center',
};

const PRESSED_OPACITY = 0.8;

const points = (side: ViewStyle['width']): number | undefined =>
  typeof side === 'number' ? side : undefined;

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
  disabled = false,
  accessibilityLabel,
}: SwitchToggleProps): ReactElement {
  const {theme} = useTheme();
  const reduceMotion = useReduceMotion();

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

  // The direction at the switch itself: on the web a subtree can have its
  // own, and it can change while the switch is mounted.
  const [rtl, onLayout] = useLayoutDirection();

  // Memoize position calculations
  const positions = useMemo(() => {
    const circlePosXStart = 0;
    const travel =
      ((switchStyles.container.width ?? mediumContainer.width) as number) -
      ((switchStyles.circle.width ?? mediumCircle.width) as number) -
      (padding.paddingRight + padding.paddingLeft);
    // The thumb rests at the start of the track, which is the right side in
    // a right-to-left layout. A translation is not mirrored with the layout,
    // so there it has to move toward the left.
    const circlePosXEnd = rtl ? -travel : travel;

    return {circlePosXStart, circlePosXEnd};
  }, [
    rtl,
    switchStyles.container.width,
    switchStyles.circle.width,
    padding,
    mediumContainer,
    smallContainer,
    largeContainer,
  ]);

  const [animXValue] = useState(new Animated.Value(isOn ? 1 : 0));

  // The state the thumb rests in or slides to.
  const shownRef = useRef(isOn);

  useEffect(() => {
    if (reduceMotion) {
      // No slide and no fade: the switch shows its new state at once.
      shownRef.current = isOn;
      animXValue.setValue(isOn ? 1 : 0);

      return;
    }

    // Only a change of state slides: not the mount, which starts in the right
    // place, and not a new `duration`.
    if (shownRef.current === isOn) {
      return;
    }

    shownRef.current = isOn;
    // From where the thumb is, so a switch turned back halfway does not jump.
    Animated.timing(animXValue, {
      toValue: isOn ? 1 : 0,
      duration,
      useNativeDriver: false,
    }).start();
  }, [animXValue, isOn, duration, reduceMotion]);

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
              // Without it the first half of the slide, and a switch that is
              // off, get a color from beyond the range.
              extrapolate: 'clamp',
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
        style={[
          elementContainer,
          {alignItems: 'flex-start'},
          paddingInline({start: padding.paddingLeft}, rtl),
          {opacity: animXValue},
          switchStyles.onElementContainer,
        ]}
      >
        {onElement}
      </Animated.View>
    ),
    [animXValue, padding, rtl, switchStyles.onElementContainer, onElement],
  );

  const OffElement = useMemo(
    () => (
      <Animated.View
        style={[
          elementContainer,
          {alignItems: 'flex-end'},
          paddingInline({end: padding.paddingRight}, rtl),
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
    [animXValue, padding, rtl, switchStyles.offElementContainer, offElement],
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
      disabled && {opacity: DISABLED_OPACITY},
    ],
    [switchStyles, padding, animXValue, disabled],
  );

  // The press target is the track. A track under 44 points gets the rest
  // from the slop on native and from the overhanging child on the web.
  const trackSize = {
    width: points(switchStyles.container.width),
    height: points(switchStyles.container.height),
  };

  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="switch"
      accessibilityState={{checked: isOn, disabled}}
      aria-checked={isOn}
      disabled={disabled}
      hitSlop={touchTargetSlop(trackSize)}
      onLayout={onLayout}
      onPress={onPress}
      style={({pressed}) => [style, pressed && {opacity: PRESSED_OPACITY}]}
      testID={testID}
      {...pressOnSpace(Platform.OS === 'web', disabled ? undefined : onPress)}
    >
      <TouchTargetOverhang {...trackSize} />
      <AnimatedContainer style={containerStyles}>
        {isOn ? OnElement : OffElement}
        {CircleButton}
      </AnimatedContainer>
    </Pressable>
  );
}

SwitchToggleContainer.displayName = 'SwitchToggle';

// Export memoized component for better performance
export const SwitchToggle = React.memo(
  SwitchToggleContainer,
) as typeof SwitchToggleContainer;

export default SwitchToggle;
