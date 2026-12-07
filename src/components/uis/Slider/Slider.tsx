/**
 * @name Slider
 *
 * Picks a number from a range by dragging a thumb along a track.
 */
import React, {useMemo, useRef, useState, type ReactElement} from 'react';
import type {
  AccessibilityActionEvent,
  StyleProp,
  ViewStyle,
} from 'react-native';
import {PanResponder, Platform, StyleSheet, View} from 'react-native';

import {useTheme} from '../../../providers/ThemeProvider';
import {inlineStart, isRTL, isRTLAt} from '../../../utils/direction';

export type SliderColor =
  'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info';

type Styles = {
  track?: StyleProp<ViewStyle>;
  fill?: StyleProp<ViewStyle>;
  thumb?: StyleProp<ViewStyle>;
};

export type SliderProps = {
  testID?: string;
  value: number;
  /** Called on every change while the thumb moves. */
  onValueChange?: (value: number) => void;
  /** Called once with the final value when the thumb is released. */
  onSlidingComplete?: (value: number) => void;
  minimumValue?: number;
  maximumValue?: number;
  /** The distance between allowed values. `0` allows any value. */
  step?: number;
  disabled?: boolean;
  color?: SliderColor;
  /** What the slider controls, for assistive technology: "Volume". */
  accessibilityLabel?: string;
  /** How the value is read aloud: `(value) => value + ' percent'`. */
  formatValue?: (value: number) => string;
  style?: StyleProp<ViewStyle>;
  styles?: Styles;
};

const THUMB_SIZE = 24;
const TRACK_HEIGHT = 4;
// The touch target, taller than the track and the thumb.
const HEIGHT = 44;
// Share of the range moved by one keyboard or assistive step without `step`.
const DEFAULT_STEPS = 10;
const PAGE_STEPS = 5;

/** Limits a value to the range and, with a step, to the nearest allowed value. */
export function snapSliderValue(
  value: number,
  minimumValue: number,
  maximumValue: number,
  step: number,
): number {
  const clamped = Math.min(
    maximumValue,
    Math.max(minimumValue, Number.isFinite(value) ? value : minimumValue),
  );

  if (!(step > 0)) {
    return clamped;
  }

  const snapped =
    minimumValue + Math.round((clamped - minimumValue) / step) * step;
  // Rounds away floating point noise such as 0.30000000000000004.
  const decimals = Math.max(
    (String(step).split('.')[1] ?? '').length,
    (String(minimumValue).split('.')[1] ?? '').length,
  );

  return Math.min(maximumValue, Number(snapped.toFixed(decimals)));
}

/** The value under a horizontal position on a track of the given width. */
export function sliderValueAt(
  x: number,
  width: number,
  minimumValue: number,
  maximumValue: number,
  step: number,
  isRTL: boolean,
): number {
  const travel = width - THUMB_SIZE;

  if (!(travel > 0)) {
    return minimumValue;
  }

  const fraction = Math.min(1, Math.max(0, (x - THUMB_SIZE / 2) / travel));

  return snapSliderValue(
    minimumValue +
      (isRTL ? 1 - fraction : fraction) * (maximumValue - minimumValue),
    minimumValue,
    maximumValue,
    step,
  );
}

export function Slider({
  testID = 'slider',
  value,
  onValueChange,
  onSlidingComplete,
  minimumValue = 0,
  maximumValue = 1,
  step = 0,
  disabled = false,
  color = 'primary',
  accessibilityLabel,
  formatValue,
  style,
  styles,
}: SliderProps): ReactElement {
  const {theme} = useTheme();
  const [width, setWidth] = useState(0);
  // One source for the direction: it maps positions to values, picks the
  // arrow keys and places the thumb.
  const [rtl, setRtl] = useState(isRTL);

  const current = snapSliderValue(value, minimumValue, maximumValue, step);
  const range = maximumValue - minimumValue;
  const fraction = range > 0 ? (current - minimumValue) / range : 0;
  const keyStep = step > 0 ? step : range / DEFAULT_STEPS;

  // The responder is created once, so it reads the latest props from here.
  const latest = useRef({
    current,
    disabled,
    keyStep,
    maximumValue,
    minimumValue,
    onSlidingComplete,
    onValueChange,
    rtl,
    step,
    width,
  });
  latest.current = {
    current,
    disabled,
    keyStep,
    maximumValue,
    minimumValue,
    onSlidingComplete,
    onValueChange,
    rtl,
    step,
    width,
  };

  const drag = useRef({startX: 0, value: current});

  const panResponder = useMemo(() => {
    const moveTo = (x: number): void => {
      const state = latest.current;
      const next = sliderValueAt(
        x,
        state.width,
        state.minimumValue,
        state.maximumValue,
        state.step,
        state.rtl,
      );

      if (next !== drag.current.value) {
        drag.current.value = next;
        state.onValueChange?.(next);
      }
    };
    const finish = (): void => {
      latest.current.onSlidingComplete?.(drag.current.value);
    };

    return PanResponder.create({
      onStartShouldSetPanResponder: () => !latest.current.disabled,
      onMoveShouldSetPanResponder: () => !latest.current.disabled,
      // A parent scroll view must not take over a horizontal drag.
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (event) => {
        drag.current = {
          startX: event.nativeEvent.locationX,
          value: latest.current.current,
        };
        moveTo(drag.current.startX);
      },
      onPanResponderMove: (_event, gesture) => {
        moveTo(drag.current.startX + gesture.dx);
      },
      onPanResponderRelease: finish,
      onPanResponderTerminate: finish,
    });
  }, []);

  const change = (next: number): void => {
    const snapped = snapSliderValue(next, minimumValue, maximumValue, step);

    if (disabled || snapped === current) {
      return;
    }

    onValueChange?.(snapped);
    onSlidingComplete?.(snapped);
  };

  const onAccessibilityAction = (event: AccessibilityActionEvent): void => {
    if (event.nativeEvent.actionName === 'increment') {
      change(current + keyStep);
    } else if (event.nativeEvent.actionName === 'decrement') {
      change(current - keyStep);
    }
  };

  const onKeyDown = (event: {
    key: string;
    preventDefault: () => void;
  }): void => {
    const forward = rtl ? 'ArrowLeft' : 'ArrowRight';
    const backward = rtl ? 'ArrowRight' : 'ArrowLeft';
    const targets: Record<string, number> = {
      [forward]: current + keyStep,
      ArrowUp: current + keyStep,
      [backward]: current - keyStep,
      ArrowDown: current - keyStep,
      PageUp: current + keyStep * PAGE_STEPS,
      PageDown: current - keyStep * PAGE_STEPS,
      Home: minimumValue,
      End: maximumValue,
    };

    if (event.key in targets) {
      event.preventDefault();
      change(targets[event.key]);
    }
  };

  const activeColor = disabled ? theme.bg.disabled : theme.button[color].bg;
  const percent = Math.round(fraction * 100);
  const valueText = formatValue?.(current) ?? String(current);
  const travel = Math.max(0, width - THUMB_SIZE);

  return (
    <View
      {...panResponder.panHandlers}
      accessibilityActions={[{name: 'increment'}, {name: 'decrement'}]}
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="adjustable"
      accessibilityState={{disabled}}
      // Assistive technology needs whole numbers, so the position is given as
      // a percentage and the real value as text.
      accessibilityValue={{min: 0, max: 100, now: percent, text: valueText}}
      accessible
      // react-native-web reads the aria props, not the two props above.
      aria-disabled={disabled}
      aria-valuemax={maximumValue}
      aria-valuemin={minimumValue}
      aria-valuenow={current}
      aria-valuetext={valueText}
      onAccessibilityAction={onAccessibilityAction}
      onLayout={(event) => {
        setWidth(event.nativeEvent.layout.width);
        setRtl(isRTLAt((event.nativeEvent as {target?: unknown}).target));
      }}
      style={[baseStyles.container, style]}
      tabIndex={disabled ? -1 : 0}
      testID={testID}
      {...(Platform.OS === 'web' ? {onKeyDown} : null)}
    >
      <View
        pointerEvents="none"
        style={[
          baseStyles.track,
          {backgroundColor: theme.role.underlay},
          styles?.track,
        ]}
      >
        <View
          style={[
            baseStyles.fill,
            {
              backgroundColor: activeColor,
              width: THUMB_SIZE / 2 + fraction * travel,
            },
            styles?.fill,
          ]}
          testID={`${testID}-fill`}
        />
      </View>
      <View
        pointerEvents="none"
        style={[
          baseStyles.thumb,
          {
            backgroundColor: theme.bg.basic,
            borderColor: activeColor,
          },
          // From the edge the fill grows from.
          inlineStart(fraction * travel, rtl),
          styles?.thumb,
        ]}
        testID={`${testID}-thumb`}
      />
    </View>
  );
}

const baseStyles = StyleSheet.create({
  container: {
    alignSelf: 'stretch',
    height: HEIGHT,
    justifyContent: 'center',
  },
  track: {
    borderRadius: TRACK_HEIGHT / 2,
    height: TRACK_HEIGHT,
    overflow: 'hidden',
  },
  fill: {
    borderRadius: TRACK_HEIGHT / 2,
    height: TRACK_HEIGHT,
  },
  thumb: {
    borderRadius: THUMB_SIZE / 2,
    borderWidth: 2,
    height: THUMB_SIZE,
    position: 'absolute',
    width: THUMB_SIZE,
  },
});

export default Slider;
