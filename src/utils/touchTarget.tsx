import React, {type ReactElement} from 'react';
import {Platform, StyleSheet, View, type Insets} from 'react-native';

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
 */
export function touchTargetSlop({width, height}: Size): Insets | undefined {
  const horizontal = shortfall(width);
  const vertical = shortfall(height);

  return horizontal === 0 && vertical === 0
    ? undefined
    : {top: vertical, bottom: vertical, left: horizontal, right: horizontal};
}

/**
 * The same extension for the web, where `hitSlop` does nothing: an invisible
 * child that overhangs the control. A click on it is a click on the control,
 * so render it inside the pressable, whose overflow must stay visible. It
 * renders nothing on native and for a control that is large enough.
 */
export function WebTouchTarget(size: Size): ReactElement | null {
  const slop = Platform.OS === 'web' ? touchTargetSlop(size) : undefined;

  if (!slop) return null;

  return (
    <View
      // Decoration for the pointer only: nothing to read, nothing to focus.
      aria-hidden
      style={[
        styles.overhang,
        {
          top: -(slop.top ?? 0),
          bottom: -(slop.bottom ?? 0),
          left: -(slop.left ?? 0),
          right: -(slop.right ?? 0),
        },
      ]}
      testID="web-touch-target"
    />
  );
}

const styles = StyleSheet.create({
  overhang: {position: 'absolute'},
});
