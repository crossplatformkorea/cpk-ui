import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  type ReactElement,
} from 'react';
import type {ViewProps} from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

/** Ink must fit its stable target even at the top of the confirmation spring. */
export const SELECTION_FEEDBACK_PEAK_SCALE = 1.12;

export interface SelectionFeedbackProps extends ViewProps {
  /**
   * The value that is selected now, such as the selected id. The animation
   * plays when it changes to another value. The first render, an unchanged
   * value and a change to `undefined` stay still.
   */
  selection?: string | number;
  /**
   * `pulse` grows the content by 12% and lets it settle, for a mark that was
   * already there. `pop` starts it at 90% first, for a mark that appears with
   * the selection.
   */
  variant?: 'pulse' | 'pop';
  /**
   * Whether this instance plays. In a group where every item gets the same
   * `selection`, pass `true` only to the item that is selected now, so only
   * its content moves.
   */
  active?: boolean;
  /** `true` keeps the item still. `false` cannot override the system setting. */
  reducedMotion?: boolean;
}

export interface SelectionFeedbackHandle {
  /**
   * Plays the animation once, for a confirmation that no change of
   * `selection` expresses. Call it from an event handler, never during
   * render. It does nothing while `active` is false or motion is reduced.
   */
  play: () => void;
}

/** Brief confirmation for a changed selection, inside a stable touch target. */
export const SelectionFeedback = forwardRef<
  SelectionFeedbackHandle,
  SelectionFeedbackProps
>(function SelectionFeedback(
  {
    selection,
    active = true,
    variant = 'pulse',
    reducedMotion,
    style,
    children,
    ...props
  }: SelectionFeedbackProps,
  ref,
): ReactElement {
  const previous = useRef(selection);
  const scale = useSharedValue(1);
  const systemReducedMotion = useReducedMotion();
  const reduce = reducedMotion === true || systemReducedMotion;
  const play = useCallback(() => {
    cancelAnimation(scale);
    if (!active || reduce) {
      scale.set(1);
      return;
    }
    if (variant === 'pop') scale.set(0.9);
    const preference = ReduceMotion.System;
    scale.set(
      withSequence(
        preference,
        withTiming(SELECTION_FEEDBACK_PEAK_SCALE, {
          duration: 100,
          easing: Easing.bezier(0.23, 1, 0.32, 1),
          reduceMotion: preference,
        }),
        withSpring(1, {
          duration: 300,
          dampingRatio: 0.8,
          reduceMotion: preference,
        }),
      ),
    );
  }, [active, reduce, scale, variant]);
  useImperativeHandle(ref, () => ({play}), [play]);
  useEffect(() => {
    const changed = !Object.is(previous.current, selection);
    previous.current = selection;
    if (changed && selection !== undefined) play();
    else if (!active || reduce) {
      cancelAnimation(scale);
      scale.set(1);
    }
    return () => cancelAnimation(scale);
  }, [active, play, reduce, scale, selection]);
  const motionStyle = useAnimatedStyle(() => ({
    transform: [{scale: scale.get()}],
  }));
  return (
    <Animated.View {...props} style={[style, motionStyle]}>
      {children}
    </Animated.View>
  );
});
