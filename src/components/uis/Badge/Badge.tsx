/**
 * @name Badge
 *
 * A count or short status, on its own or pinned to the corner of another
 * element.
 */
import React, {type ReactElement, type ReactNode} from 'react';
import type {StyleProp, TextStyle, ViewStyle} from 'react-native';
import {Platform, StyleSheet, useWindowDimensions, View} from 'react-native';

import {useLayoutDirection} from '../../../hooks/useLayoutDirection';
import {useTheme} from '../../../providers/ThemeProvider';
import {inlineEnd, mirroredSides} from '../../../utils/direction';
import {onSurfaceColor} from '../../../utils/theme';
import {Typography} from '../Typography/Typography';
import {formatBadgeText} from './utils';

export type BadgeColor =
  'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info' | 'light';
export type BadgeType = 'solid' | 'outlined';
export type BadgeSize = 'small' | 'medium';

type Styles = {
  /** The wrapper around `children`, when the badge is pinned to them. */
  container?: StyleProp<ViewStyle>;
  /** The pill, or the dot, itself. */
  badge?: StyleProp<ViewStyle>;
  /** The text inside the pill. */
  text?: StyleProp<TextStyle>;
};

export type BadgeProps = {
  /** Identifies the pill, or the dot, in tests. */
  testID?: string;
  /** What the badge says. Without it the badge is a dot. */
  text?: string | number;
  /** A number above `max` is shown as `max+`. */
  max?: number;
  /** Show a numeric `0`. By default a zero count hides the badge. */
  showZero?: boolean;
  /**
   * The theme color that carries the meaning: `danger` for something that
   * needs attention, `success` for a good state, and so on.
   */
  color?: BadgeColor;
  /**
   * `solid` fills the badge with `color`. `outlined` draws the border and
   * the text in `color` on the page background, for a quieter status.
   */
  type?: BadgeType;
  /**
   * `medium` is 20 points tall, or an 8 point dot. `small` is 16 points
   * tall, or a 6 point dot.
   */
  size?: BadgeSize;
  /**
   * What the badge means, for assistive technology: "3 unread messages"
   * rather than "3". A dot has no text, so it needs this to be announced.
   */
  accessibilityLabel?: string;
  /** An element to pin the badge to, at its top trailing corner. */
  children?: ReactNode;
  /**
   * Style of the badge on its own. With `children` it styles the wrapper
   * around them instead, and `styles.badge` reaches the badge.
   */
  style?: StyleProp<ViewStyle>;
  /** Styles for each part: `container`, `badge` and `text`. */
  styles?: Styles;
};

const METRICS = {
  small: {height: 16, dot: 6, fontSize: 10, paddingHorizontal: 4},
  medium: {height: 20, dot: 8, fontSize: 12, paddingHorizontal: 6},
} as const;

const LINE_HEIGHT = 1.3;

// A badge is pinned to icons that do not grow with the system text, so it
// stops at twice its size before it covers them.
const MAX_FONT_SCALE = 2;

export function Badge({
  testID = 'badge',
  text,
  max = 99,
  showZero = false,
  color = 'danger',
  type = 'solid',
  size = 'medium',
  accessibilityLabel,
  children,
  style,
  styles,
}: BadgeProps): ReactElement | null {
  const {theme} = useTheme();
  const [rtl, onLayout] = useLayoutDirection();

  const hidden = text === 0 && !showZero;
  const label = formatBadgeText(text, max);
  const {fontScale} = useWindowDimensions();

  const metrics = METRICS[size];
  const lineHeight = metrics.fontSize * LINE_HEIGHT;
  // Text that the system enlarges takes the badge with it. In a fixed height
  // its line would be cut off.
  const height =
    metrics.height +
    lineHeight * (Math.min(Math.max(1, fontScale), MAX_FONT_SCALE) - 1);
  const {bg, text: onBg} = theme.button[color];
  const outlined = type === 'outlined';
  // An outlined badge draws its color on the page, not under its own text.
  const line = onSurfaceColor(theme, color);
  const announced = accessibilityLabel ?? label;

  const badge = hidden ? null : (
    <View
      accessibilityLabel={announced}
      // The web has no "text" role, and a label needs a role to be valid
      // there: a labelled badge is an image of its meaning.
      accessibilityRole={
        announced ? (Platform.OS === 'web' ? 'image' : 'text') : undefined
      }
      // A dot without a label carries no information to announce.
      accessible={!!announced}
      style={mirroredSides(
        [
          baseStyles.badge,
          label === undefined
            ? {
                width: metrics.dot,
                height: metrics.dot,
                borderRadius: metrics.dot / 2,
              }
            : {
                minWidth: height,
                height,
                borderRadius: height / 2,
                paddingHorizontal: metrics.paddingHorizontal,
              },
          outlined
            ? {
                borderWidth: 1,
                borderColor: line,
                backgroundColor: theme.bg.basic,
              }
            : {backgroundColor: bg},
          children !== undefined && baseStyles.pinnedBadge,
          children === undefined && style,
          styles?.badge,
        ],
        rtl,
      )}
      testID={testID}
    >
      {label === undefined ? null : (
        <Typography.Body4
          maxFontSizeMultiplier={MAX_FONT_SCALE}
          numberOfLines={1}
          style={[
            {
              color: outlined ? line : onBg,
              fontSize: metrics.fontSize,
              lineHeight,
            },
            styles?.text,
          ]}
        >
          {label}
        </Typography.Body4>
      )}
    </View>
  );

  if (children === undefined) {
    return badge;
  }

  return (
    <View
      // Native has one direction for the whole app, and needs no layout event.
      onLayout={Platform.OS === 'web' ? onLayout : undefined}
      style={[baseStyles.container, style, styles?.container]}
    >
      {children}
      {badge ? (
        <View style={[baseStyles.corner, inlineEnd(0, rtl)]}>{badge}</View>
      ) : null}
    </View>
  );
}

const baseStyles = StyleSheet.create({
  container: {
    alignSelf: 'flex-start',
  },
  badge: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    justifyContent: 'center',
  },
  // The top trailing corner, as a point. The badge hangs from it rather than
  // from the container: Yoga limits an absolute child to the width of its
  // parent, which cut "99+" short on an icon narrower than the badge. A parent
  // without a width sets no such limit.
  corner: {
    position: 'absolute',
    top: 0,
    width: 0,
    height: 0,
  },
  pinnedBadge: {
    // `end` follows the reading direction, so the badge mirrors in RTL.
    end: -4,
    position: 'absolute',
    top: -4,
  },
});

export default Badge;
