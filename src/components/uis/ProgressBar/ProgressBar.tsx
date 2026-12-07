/**
 * @name ProgressBar
 *
 * How much of a task is done, or that work of unknown length is under way.
 */
import React, {useEffect, useRef, useState, type ReactElement} from 'react';
import type {StyleProp, ViewStyle} from 'react-native';
import {Animated, Easing, Platform, View} from 'react-native';

import {useTheme} from '../../../providers/ThemeProvider';
import {isRTL, isRTLAt} from '../../../utils/direction';
import {useReduceMotion} from '../Calendar/useCalendarState';

export type ProgressBarColor =
  'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info';

type Styles = {
  track?: StyleProp<ViewStyle>;
  fill?: StyleProp<ViewStyle>;
};

export type ProgressBarProps = {
  testID?: string;
  /**
   * The completed fraction, from 0 to 1. Leave it out while the amount of
   * work is unknown, and the bar shows a moving segment instead.
   */
  value?: number;
  color?: ProgressBarColor;
  /** Thickness in points. */
  height?: number;
  /** What is progressing, for assistive technology: "Uploading photo". */
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  styles?: Styles;
};

const CHANGE_MS = 200;
const SWEEP_MS = 1200;
// Width of the moving segment, as a fraction of the track.
const SEGMENT = 0.4;

/** Limits a value to the range 0 to 1. Anything that is not a number is 0. */
export function clampProgress(value: number): number {
  return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;
}

export function ProgressBar({
  testID = 'progress-bar',
  value,
  color = 'primary',
  height = 4,
  accessibilityLabel,
  style,
  styles,
}: ProgressBarProps): ReactElement {
  const {theme} = useTheme();
  const reduceMotion = useReduceMotion();
  const [trackWidth, setTrackWidth] = useState(0);
  const [rtl, setRtl] = useState(isRTL);

  const indeterminate = value === undefined;
  const fraction = indeterminate ? 0 : clampProgress(value);
  const progress = useRef(new Animated.Value(fraction)).current;
  const sweep = useRef(new Animated.Value(0)).current;
  const sweeping = indeterminate && !reduceMotion && trackWidth > 0;

  useEffect(() => {
    if (indeterminate) {
      return;
    }

    if (reduceMotion) {
      progress.setValue(fraction);

      return;
    }

    const change = Animated.timing(progress, {
      toValue: fraction,
      duration: CHANGE_MS,
      easing: Easing.out(Easing.quad),
      // Width cannot run on the native driver.
      useNativeDriver: false,
    });

    change.start();

    return () => change.stop();
  }, [fraction, indeterminate, progress, reduceMotion]);

  useEffect(() => {
    if (!sweeping) {
      return;
    }

    sweep.setValue(0);

    const loop = Animated.loop(
      Animated.timing(sweep, {
        toValue: 1,
        duration: SWEEP_MS,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: Platform.OS !== 'web',
      }),
    );

    loop.start();

    return () => loop.stop();
  }, [sweep, sweeping]);

  // The segment starts at the leading edge, so it travels the other way in
  // right-to-left layouts.
  const direction = rtl ? -1 : 1;
  const fillStyle = indeterminate
    ? sweeping
      ? {
          width: `${SEGMENT * 100}%` as const,
          transform: [
            {
              translateX: sweep.interpolate({
                inputRange: [0, 1],
                outputRange: [
                  -SEGMENT * trackWidth * direction,
                  trackWidth * direction,
                ],
              }),
            },
          ],
        }
      : // Still, for reduced motion: a dimmed full bar reads as "working".
        {width: '100%' as const, opacity: 0.5}
    : {
        width: progress.interpolate({
          inputRange: [0, 1],
          outputRange: ['0%', '100%'],
        }),
      };

  return (
    <View
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="progressbar"
      accessibilityState={{busy: indeterminate}}
      accessibilityValue={
        indeterminate
          ? undefined
          : {min: 0, max: 100, now: Math.round(fraction * 100)}
      }
      accessible
      // react-native-web reads the aria props, not the two props above.
      aria-busy={indeterminate}
      aria-valuemax={indeterminate ? undefined : 100}
      aria-valuemin={indeterminate ? undefined : 0}
      aria-valuenow={indeterminate ? undefined : Math.round(fraction * 100)}
      onLayout={(event) => {
        setTrackWidth(event.nativeEvent.layout.width);
        setRtl(isRTLAt((event.nativeEvent as {target?: unknown}).target));
      }}
      style={[
        {
          height,
          borderRadius: height / 2,
          backgroundColor: theme.role.underlay,
          overflow: 'hidden',
          alignSelf: 'stretch',
          alignItems: 'flex-start',
        },
        style,
        styles?.track,
      ]}
      testID={testID}
    >
      <Animated.View
        style={[
          {
            height: '100%',
            borderRadius: height / 2,
            backgroundColor: theme.button[color].bg,
          },
          fillStyle,
          styles?.fill,
        ]}
        testID={`${testID}-fill`}
      />
    </View>
  );
}

export default ProgressBar;
