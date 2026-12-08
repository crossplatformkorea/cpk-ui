import React, {type ReactElement} from 'react';
import {StyleSheet, View, type Insets} from 'react-native';

/** The smallest side of a comfortable touch target, in points. */
export const MIN_TOUCH_TARGET = 44;

type Size = {
  /** The drawn width of the control. Leave it out when it is wide enough. */
  width?: number;
  /** The drawn height of the control. Leave it out when it is tall enough. */
  height?: number;
};

const shortfall = (side: number | undefined): number =>
  side === undefined ? 0 : Math.max(0, (MIN_TOUCH_TARGET - side) / 2);

/**
 * How far past each edge a control smaller than 44 points takes a touch, so
 * that its target is 44 points without the control being drawn larger.
 * Undefined when the control is large enough already.
 *
 * Pass it as the `hitSlop` of the pressable itself. React Native never
 * extends a touch area past the bounds of the parent view, so a parent that
 * wraps the control tightly limits the target to its own bounds; render a
 * `TouchTargetOverhang` inside the pressable for that case. Do not put the
 * slop on a wrapper that is not pressable: the band would take touches meant
 * for a neighbor and do nothing with them.
 */
export function touchTargetSlop({width, height}: Size): Insets | undefined {
  const horizontal = shortfall(width);
  const vertical = shortfall(height);

  return horizontal === 0 && vertical === 0
    ? undefined
    : {top: vertical, bottom: vertical, left: horizontal, right: horizontal};
}

/**
 * The same extension as a view: an invisible child that overhangs the
 * control. A touch on it is a touch on the control, so render it inside the
 * pressable, whose overflow must stay visible.
 *
 * Unlike `hitSlop` it works on the web, and on iOS and Android it is not cut
 * off by a parent that wraps the control tightly: a child that overflows its
 * parents still takes the touches that land on it. It renders nothing for a
 * control that is large enough.
 */
export function TouchTargetOverhang(size: Size): ReactElement | null {
  const slop = touchTargetSlop(size);

  if (!slop) return null;

  return (
    <View
      // For the finger and the pointer only: nothing to read or to focus.
      aria-hidden
      style={[
        styles.overhang,
        {
          top: -(slop.top ?? 0),
          bottom: -(slop.bottom ?? 0),
          // The same on both sides, so logical edges read the same in a
          // right-to-left layout.
          start: -(slop.left ?? 0),
          end: -(slop.right ?? 0),
        },
      ]}
      testID="touch-target-overhang"
    />
  );
}

const styles = StyleSheet.create({
  overhang: {position: 'absolute'},
});
