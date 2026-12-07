/**
 * @name Badge
 *
 * A count or short status, on its own or pinned to the corner of another
 * element.
 */
import React, {type ReactElement, type ReactNode} from 'react';
import type {StyleProp, TextStyle, ViewStyle} from 'react-native';
import {Platform, StyleSheet, View} from 'react-native';

import {useTheme} from '../../../providers/ThemeProvider';
import {Typography} from '../Typography/Typography';

export type BadgeColor =
  'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info' | 'light';
export type BadgeType = 'solid' | 'outlined';
export type BadgeSize = 'small' | 'medium';

type Styles = {
  /** The wrapper around `children`, when the badge is pinned to them. */
  container?: StyleProp<ViewStyle>;
  badge?: StyleProp<ViewStyle>;
  text?: StyleProp<TextStyle>;
};

export type BadgeProps = {
  testID?: string;
  /** What the badge says. Without it the badge is a dot. */
  text?: string | number;
  /** A number above `max` is shown as `max+`. */
  max?: number;
  /** Show a numeric `0`. By default a zero count hides the badge. */
  showZero?: boolean;
  color?: BadgeColor;
  type?: BadgeType;
  size?: BadgeSize;
  /**
   * What the badge means, for assistive technology: "3 unread messages"
   * rather than "3". A dot has no text, so it needs this to be announced.
   */
  accessibilityLabel?: string;
  /** An element to pin the badge to, at its top trailing corner. */
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  styles?: Styles;
};

const METRICS = {
  small: {height: 16, dot: 6, fontSize: 10, paddingHorizontal: 4},
  medium: {height: 20, dot: 8, fontSize: 12, paddingHorizontal: 6},
} as const;

/** The text a badge shows for a value, or `undefined` for a dot. */
export function formatBadgeText(
  text: string | number | undefined,
  max: number,
): string | undefined {
  if (text === undefined || text === '') {
    return undefined;
  }

  return typeof text === 'number' && text > max ? `${max}+` : String(text);
}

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

  const hidden = text === 0 && !showZero;
  const label = formatBadgeText(text, max);
  const metrics = METRICS[size];
  const {bg, text: onBg} = theme.button[color];
  const outlined = type === 'outlined';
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
      style={[
        baseStyles.badge,
        label === undefined
          ? {
              width: metrics.dot,
              height: metrics.dot,
              borderRadius: metrics.dot / 2,
            }
          : {
              minWidth: metrics.height,
              height: metrics.height,
              borderRadius: metrics.height / 2,
              paddingHorizontal: metrics.paddingHorizontal,
            },
        outlined
          ? {borderWidth: 1, borderColor: bg, backgroundColor: theme.bg.basic}
          : {backgroundColor: bg},
        children !== undefined && baseStyles.pinned,
        children === undefined && style,
        styles?.badge,
      ]}
      testID={testID}
    >
      {label === undefined ? null : (
        <Typography.Body4
          numberOfLines={1}
          style={[
            {
              color: outlined ? bg : onBg,
              fontSize: metrics.fontSize,
              lineHeight: metrics.fontSize * 1.3,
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
    <View style={[baseStyles.container, style, styles?.container]}>
      {children}
      {badge}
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
  pinned: {
    position: 'absolute',
    top: -4,
    // `end` follows the reading direction, so the badge mirrors in RTL.
    end: -4,
  },
});

export default Badge;
