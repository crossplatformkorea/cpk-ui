/**
 * @name Chip
 *
 * A compact label for a filter, a choice or a tag. It can be pressed,
 * selected and removed.
 */
import React, {type ReactElement} from 'react';
import type {StyleProp, TextStyle, ViewStyle} from 'react-native';
import {
  Platform,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';

import {useLayoutDirection} from '../../../hooks/useLayoutDirection';
import {useTheme} from '../../../providers/ThemeProvider';
import {mirroredSides, paddingInline} from '../../../utils/direction';
import {
  MIN_TOUCH_TARGET,
  TouchTargetOverhang,
} from '../../../utils/touchTarget';
import {Icon} from '../Icon/Icon';
import {Typography} from '../Typography/Typography';

export type ChipColor =
  'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info';
export type ChipSize = 'small' | 'medium';

type Styles = {
  /** The pill: its border, fill and shape. It is applied after `style`. */
  container?: StyleProp<ViewStyle>;
  /** The chip's text. */
  text?: StyleProp<TextStyle>;
  /** The remove button that `onClose` adds. */
  close?: StyleProp<ViewStyle>;
};

export type ChipProps = {
  /**
   * Identifies the chip in tests. The pressable label and the remove button
   * derive theirs from it: `chip-press` and `chip-close`.
   */
  testID?: string;
  /**
   * The chip's text, kept on one line. It is also the name assistive
   * technology reads unless `accessibilityLabel` is set.
   */
  text: string;
  /** Fills the chip with `color`. Pass a boolean to make it a toggle. */
  selected?: boolean;
  /**
   * Dims the text and the remove icon, drops the selected fill, and stops the
   * chip and its remove button from being pressed.
   */
  disabled?: boolean;
  /** The fill when selected. */
  color?: ChipColor;
  /** Height of the chip: `medium` is 32 points and `small` 24. */
  size?: ChipSize;
  /** An icon or avatar before the text. */
  startElement?: ReactElement;
  /**
   * Makes the chip a button and is called when it is pressed. Without it the
   * chip is plain text. The component does not change `selected` itself.
   */
  onPress?: () => void;
  /** Adds a remove button after the text. */
  onClose?: () => void;
  /** Label of the remove button. Defaults to "Remove" and the chip text. */
  closeAccessibilityLabel?: string;
  /** Names the chip for assistive technology in place of `text`. */
  accessibilityLabel?: string;
  /** Style of the pill. `styles.container` is applied after it. */
  style?: StyleProp<ViewStyle>;
  /** Styles for each part: `container`, `text` and `close`. */
  styles?: Styles;
};

const BORDER_WIDTH = 1;
const LINE_HEIGHT = 1.4;

const METRICS = {
  small: {height: 24, paddingHorizontal: 8, fontSize: 12, icon: 12},
  medium: {height: 32, paddingHorizontal: 12, fontSize: 14, icon: 14},
} as const;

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

  const {fontScale} = useWindowDimensions();
  const [rtl, onLayout] = useLayoutDirection();

  const metrics = METRICS[size];
  const lineHeight = metrics.fontSize * LINE_HEIGHT;
  // Text that the system enlarges takes the pill with it. In a fixed height
  // its line would be cut off.
  const height = metrics.height + lineHeight * (Math.max(1, fontScale) - 1);
  const fill = theme.button[color];
  const foreground = disabled
    ? theme.text.disabled
    : selected
      ? fill.text
      : theme.text.basic;
  // Chips are shorter than a comfortable touch target, so presses are accepted
  // in a 44 point tall band around them. The buttons fill the pill inside its
  // border, so they are shorter than the pill and reach further to the same
  // band.
  const givenHeight = StyleSheet.flatten([style, styles?.container])?.height;
  const pillHeight = typeof givenHeight === 'number' ? givenHeight : height;
  const buttonHeight = pillHeight - 2 * BORDER_WIDTH;
  const pillSlop = Math.max(0, (MIN_TOUCH_TARGET - pillHeight) / 2);
  const buttonSlop = Math.max(0, (MIN_TOUCH_TARGET - buttonHeight) / 2);
  // The remove button also takes 4 points before it and 8 points past the end
  // of the chip. `hitSlop` names physical sides, and the end is on the left
  // in a right-to-left layout.
  const closeSlop = rtl ? {left: 8, right: 4} : {left: 4, right: 8};
  const endSlop = rtl ? {left: 8} : {right: 8};
  const labelPadding = paddingInline(
    {
      start: metrics.paddingHorizontal,
      end: onClose ? 4 : metrics.paddingHorizontal,
    },
    rtl,
  );

  const label = (
    <>
      {startElement}
      <Typography.Body3
        numberOfLines={1}
        style={[
          {
            color: foreground,
            fontSize: metrics.fontSize,
            lineHeight,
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
      // On iOS and Android a touch outside a parent reaches its children only
      // when the parent takes it too. A pressable chip fills its pill, so the
      // pill carries the slop of its buttons. Around a chip that is not
      // pressable that slop would take touches and do nothing with them.
      hitSlop={
        onPress
          ? {
              top: pillSlop,
              bottom: pillSlop,
              ...(onClose ? endSlop : null),
            }
          : undefined
      }
      // Native has one direction for the whole app, and needs no layout event.
      onLayout={Platform.OS === 'web' ? onLayout : undefined}
      style={[
        baseStyles.container,
        {
          height,
          borderRadius: height / 2,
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
          hitSlop={{top: buttonSlop, bottom: buttonSlop}}
          onPress={onPress}
          // react-native-web does not map accessibilityState. A toggle
          // button states whether it is on through aria-pressed.
          {...(Platform.OS === 'web' && selected !== undefined
            ? {'aria-pressed': selected}
            : null)}
          style={({pressed}) => [
            baseStyles.label,
            {
              ...labelPadding,
              opacity: pressed ? 0.6 : 1,
            },
          ]}
          testID={`${testID}-press`}
        >
          <TouchTargetOverhang height={buttonHeight} />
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
              ...labelPadding,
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
          hitSlop={{top: buttonSlop, bottom: buttonSlop, ...closeSlop}}
          onPress={onClose}
          style={({pressed}) =>
            mirroredSides(
              [
                baseStyles.close,
                {
                  paddingEnd: metrics.paddingHorizontal - 2,
                  opacity: pressed ? 0.6 : 1,
                },
                styles?.close,
              ],
              rtl,
            )
          }
          testID={`${testID}-close`}
        >
          {/* The band only: on the web the button takes nothing sideways. */}
          <TouchTargetOverhang height={buttonHeight} />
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
    borderWidth: BORDER_WIDTH,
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
