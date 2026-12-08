/**
 * @name Skeleton
 *
 * A placeholder in the shape of content that is still loading.
 */
import React, {useEffect, useRef, type ReactElement} from 'react';
import type {DimensionValue, StyleProp, ViewStyle} from 'react-native';
import {Animated, Easing, Platform} from 'react-native';

import {useTheme} from '../../../providers/ThemeProvider';
import {useReduceMotion} from '../Calendar/useCalendarState';

export type SkeletonShape = 'rounded' | 'rectangle' | 'circle';

export type SkeletonProps = {
  /** Identifies the placeholder in tests. */
  testID?: string;
  /**
   * Width in points, or a share of the parent such as `'60%'`. Vary it from
   * line to line so a block of text does not look like a solid box.
   */
  width?: DimensionValue;
  /**
   * Height in points, or a share of the parent. Match the line height or the
   * size of what will appear, so the layout does not jump when it loads.
   */
  height?: DimensionValue;
  /**
   * `rounded` suits a line of text or a card, `rectangle` an image, and
   * `circle` an avatar (give it equal `width` and `height`).
   */
  shape?: SkeletonShape;
  /** Pulse while loading. Always off when the system asks to reduce motion. */
  animated?: boolean;
  /**
   * Style of the placeholder, applied after the size and the shape. Use it
   * for margins or a corner radius of your own.
   */
  style?: StyleProp<ViewStyle>;
};

const PULSE_MS = 800;
const DIMMED_OPACITY = 0.4;
// Large enough to round any size into a circle or a pill.
const FULL_RADIUS = 9999;
const RADII = {rounded: 6, rectangle: 0, circle: FULL_RADIUS} as const;

export function Skeleton({
  testID = 'skeleton',
  width = '100%',
  height = 16,
  shape = 'rounded',
  animated = true,
  style,
}: SkeletonProps): ReactElement {
  const {theme} = useTheme();
  const reduceMotion = useReduceMotion();
  const opacity = useRef(new Animated.Value(1)).current;
  const pulsing = animated && !reduceMotion;

  useEffect(() => {
    if (!pulsing) {
      opacity.setValue(1);

      return;
    }

    const timing = (toValue: number): Animated.CompositeAnimation =>
      Animated.timing(opacity, {
        toValue,
        duration: PULSE_MS,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: Platform.OS !== 'web',
      });
    const pulse = Animated.loop(
      Animated.sequence([timing(DIMMED_OPACITY), timing(1)]),
    );

    pulse.start();

    return () => pulse.stop();
  }, [opacity, pulsing]);

  return (
    <Animated.View
      // A placeholder says nothing useful to a screen reader. Mark the region
      // that is loading as busy instead.
      accessibilityElementsHidden
      accessible={false}
      aria-hidden
      importantForAccessibility="no-hide-descendants"
      style={[
        {
          width,
          height,
          borderRadius: RADII[shape],
          backgroundColor: theme.role.underlay,
          opacity,
        },
        style,
      ]}
      testID={testID}
    />
  );
}

export default Skeleton;
