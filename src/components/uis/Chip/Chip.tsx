/**
 * @name Chip
 *
 * A compact label for a filter, a choice or a tag. It can be pressed,
 * selected and removed.
 */
import React, {type ReactElement} from 'react';
import type {StyleProp, TextStyle, ViewStyle} from 'react-native';
import {Platform, Pressable, StyleSheet, View} from 'react-native';

import {useTheme} from '../../../providers/ThemeProvider';
import {Icon} from '../Icon/Icon';
import {Typography} from '../Typography/Typography';

export type ChipColor =
  'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info';
export type ChipSize = 'small' | 'medium';

type Styles = {
  container?: StyleProp<ViewStyle>;
  text?: StyleProp<TextStyle>;
  close?: StyleProp<ViewStyle>;
};

export type ChipProps = {
  testID?: string;
  text: string;
  /** Fills the chip with `color`. Pass a boolean to make it a toggle. */
  selected?: boolean;
  disabled?: boolean;
  /** The fill when selected. */
  color?: ChipColor;
  size?: ChipSize;
  /** An icon or avatar before the text. */
  startElement?: ReactElement;
  onPress?: () => void;
  /** Adds a remove button after the text. */
  onClose?: () => void;
  /** Label of the remove button. Defaults to "Remove" and the chip text. */
  closeAccessibilityLabel?: string;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  styles?: Styles;
};

const METRICS = {
  small: {height: 24, paddingHorizontal: 8, fontSize: 12, icon: 12},
  medium: {height: 32, paddingHorizontal: 12, fontSize: 14, icon: 14},
} as const;

// Chips are shorter than a comfortable touch target, so presses are accepted
// in a 44 point tall band around them.
const TOUCH_TARGET = 44;

export function Chip({
  testID = 'chip',
  text,
  selected,
  disabled = false,
  color = 'primary',
  size = 'medium',
  startElement,
  onPress,
  onClose,
  closeAccessibilityLabel,
  accessibilityLabel,
  style,
  styles,
}: ChipProps): ReactElement {
  const {theme} = useTheme();

  const metrics = METRICS[size];
  const fill = theme.button[color];
  const foreground = disabled
    ? theme.text.disabled
    : selected
      ? fill.text
      : theme.text.basic;
  const verticalSlop = (TOUCH_TARGET - metrics.height) / 2;

  const label = (
    <>
      {startElement}
      <Typography.Body3
        numberOfLines={1}
        style={[
          {
            color: foreground,
            fontSize: metrics.fontSize,
            lineHeight: metrics.fontSize * 1.4,
          },
          baseStyles.text,
          styles?.text,
        ]}
      >
        {text}
      </Typography.Body3>
    </>
  );

  return (
    <View
      style={[
        baseStyles.container,
        {
          height: metrics.height,
          borderRadius: metrics.height / 2,
          borderColor: selected && !disabled ? fill.bg : theme.role.border,
          backgroundColor: selected && !disabled ? fill.bg : theme.bg.basic,
        },
        style,
        styles?.container,
      ]}
      testID={testID}
    >
      {onPress ? (
        <Pressable
          accessibilityLabel={accessibilityLabel ?? text}
          accessibilityRole="button"
          accessibilityState={{
            disabled,
            ...(selected === undefined ? null : {selected}),
          }}
          disabled={disabled}
          hitSlop={{top: verticalSlop, bottom: verticalSlop}}
          onPress={onPress}
          // react-native-web does not map accessibilityState. A toggle
          // button states whether it is on through aria-pressed.
          {...(Platform.OS === 'web' && selected !== undefined
            ? {'aria-pressed': selected}
            : null)}
          style={({pressed}) => [
            baseStyles.label,
            {
              paddingStart: metrics.paddingHorizontal,
              paddingEnd: onClose ? 4 : metrics.paddingHorizontal,
              opacity: pressed ? 0.6 : 1,
            },
          ]}
          testID={`${testID}-press`}
        >
          {label}
        </Pressable>
      ) : (
        <View
          // On the web the visible text already is the name, and a label
          // without a role is invalid there.
          {...(Platform.OS === 'web'
            ? {
                ...(accessibilityLabel
                  ? {accessibilityLabel, role: 'group' as const}
                  : null),
                // Marks the dimmed text as inactive, which it is.
                ...(disabled ? {'aria-disabled': true} : null),
              }
            : {
                accessibilityLabel: accessibilityLabel ?? text,
                accessibilityRole: 'text' as const,
                accessible: true,
              })}
          style={[
            baseStyles.label,
            {
              paddingStart: metrics.paddingHorizontal,
              paddingEnd: onClose ? 4 : metrics.paddingHorizontal,
            },
          ]}
        >
          {label}
        </View>
      )}
      {onClose ? (
        <Pressable
          accessibilityLabel={closeAccessibilityLabel ?? `Remove ${text}`}
          accessibilityRole="button"
          accessibilityState={{disabled}}
          disabled={disabled}
          hitSlop={{
            top: verticalSlop,
            bottom: verticalSlop,
            left: 4,
            right: 8,
          }}
          onPress={onClose}
          style={({pressed}) => [
            baseStyles.close,
            {
              paddingEnd: metrics.paddingHorizontal - 2,
              opacity: pressed ? 0.6 : 1,
            },
            styles?.close,
          ]}
          testID={`${testID}-close`}
        >
          <Icon color={foreground} name="X" size={metrics.icon} />
        </Pressable>
      ) : null}
    </View>
  );
}

const baseStyles = StyleSheet.create({
  container: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderWidth: 1,
    flexDirection: 'row',
    maxWidth: '100%',
  },
  label: {
    alignItems: 'center',
    alignSelf: 'stretch',
    columnGap: 6,
    flexDirection: 'row',
    flexShrink: 1,
  },
  text: {
    flexShrink: 1,
  },
  close: {
    alignItems: 'center',
    alignSelf: 'stretch',
    justifyContent: 'center',
    paddingStart: 2,
  },
});

export default Chip;
